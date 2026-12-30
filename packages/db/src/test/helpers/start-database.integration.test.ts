import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findContainerImage } from "./find-container-image.js";
import { findContainers } from "./find-containers.js";
import { readComposeImage } from "./read-compose-image.js";
import { startDatabase } from "./start-database.js";

type Database = Awaited<ReturnType<typeof startDatabase>>;

const databases: Database[] = [];
const clients: pg.Client[] = [];

const start = async (): Promise<Database> => {
  const database = await startDatabase();
  databases.push(database);
  return database;
};

const connect = async ({ connectionUri }: Database): Promise<pg.Client> => {
  const client = new pg.Client({ connectionString: connectionUri });
  await client.connect();
  clients.push(client);
  return client;
};

describe("temporary database", () => {
  let first: pg.Client;
  let second: pg.Client;
  let observer: pg.Client;
  let firstUri: string;

  beforeAll(async () => {
    const [firstDatabase, secondDatabase] = await Promise.all([
      start(),
      start(),
    ]);
    firstUri = firstDatabase.connectionUri;
    first = await connect(firstDatabase);
    second = await connect(secondDatabase);
    observer = await connect(firstDatabase);
  });

  afterAll(async () => {
    await Promise.all(clients.map((client) => client.end()));
    await Promise.all(databases.map((database) => database.stop()));
  });

  it("connects and reports major version 19", async () => {
    const { rows } = await first.query("SHOW server_version_num");

    expect(rows[0].server_version_num).toMatch(/^19\d{4}$/);
  });

  it("runs the Postgres image that Compose reports", async () => {
    expect(await findContainerImage(firstUri)).toBe(await readComposeImage());
  });

  it("commits a transaction, and rolls one back", async () => {
    await first.query("CREATE TABLE entries (label text)");
    await first.query("BEGIN");
    await first.query("INSERT INTO entries VALUES ('committed')");
    await first.query("COMMIT");
    await first.query("BEGIN");
    await first.query("INSERT INTO entries VALUES ('rolled back')");
    await first.query("ROLLBACK");

    const { rows } = await observer.query("SELECT label FROM entries");

    expect(rows).toEqual([{ label: "committed" }]);
  });

  it("two databases from the helper do not share data", async () => {
    await first.query("CREATE TABLE only_in_first (label text)");

    const { rows } = await second.query(
      "SELECT to_regclass('only_in_first') AS found",
    );

    expect(rows).toEqual([{ found: null }]);
  });

  describe("cleanup", () => {
    let third: Database;

    beforeAll(async () => {
      third = await start();
    });

    it("removes the container when stopped", async () => {
      expect(await findContainers(third.connectionUri)).toHaveLength(1);

      await third.stop();

      expect(await findContainers(third.connectionUri)).toEqual([]);
    });
  });
});
