import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkUpgrade } from "./check-upgrade.js";
import { UPGRADE_TIMEOUT_MS } from "./constants/upgrade.js";
import { createUpgradeRepository } from "./helpers/create-upgrade-repository.js";
import { findContainers } from "./helpers/find-containers.js";
import { runBuiltCommand } from "./helpers/run-built-command.js";
import { startDatabase } from "./helpers/start-database.js";

const first = { when: 1000, sql: "CREATE TABLE first (id int)" };
const second = { when: 2000, sql: "CREATE TABLE second (id int)" };
const added = { when: 3000, sql: "CREATE TABLE added (id int)" };

describe("the upgrade check", { timeout: UPGRADE_TIMEOUT_MS }, () => {
  let repository: Awaited<ReturnType<typeof createUpgradeRepository>>;
  let containerUris: string[];

  const start = vi.fn(async () => {
    const database = await startDatabase();
    containerUris.push(database.connectionUri);
    return database;
  });

  const check = () => checkUpgrade({ folder: repository.path, start });

  const release = async (tag = "v0.1.0") => {
    await repository.commitMigrations([first, second]);
    repository.tagRelease(tag);
  };

  const expectNoContainers = async () => {
    for (const uri of containerUris) {
      expect(await findContainers(uri)).toEqual([]);
    }
  };

  beforeEach(async () => {
    containerUris = [];
    start.mockClear();
    repository = await createUpgradeRepository();
  });

  afterEach(async () => {
    await repository.remove();
  });

  it("a new migration upgrades the previous release", async () => {
    await release();
    await repository.commitMigrations([first, second, added]);

    await expect(check()).resolves.toBe(
      "The current migrations upgrade v0.1.0.",
    );
    expect(start).toHaveBeenCalledOnce();
  });

  it.each([
    {
      change: "changed",
      migrations: [{ ...first, sql: "CREATE TABLE other (id int)" }, second],
      message: "Migration migration_1000 was changed after it was applied",
    },
    {
      change: "removed",
      migrations: [second],
      message: "1970-01-01T00:00:01.000Z was applied, but its file was removed",
    },
    {
      change: "put out of order",
      migrations: [first, second, { ...added, when: 1500 }],
      message: "Migration migration_1500 is dated earlier",
    },
  ])(
    "reports a released migration that was $change",
    async ({ migrations, message }) => {
      await release();
      await repository.commitMigrations(migrations);

      await expect(check()).rejects.toThrow(message);
    },
  );

  it("reports a new migration that fails on the released schema", async () => {
    await release();
    await repository.commitMigrations([
      first,
      second,
      { when: 3000, sql: "CREATE TABLE first (id int)" },
    ]);

    await expect(check()).rejects.toMatchObject({
      cause: { message: 'relation "first" already exists' },
    });
  });

  it("uses the highest version", async () => {
    await release("v0.9.0");
    await release("v0.10.0");
    repository.tagRelease("v1.0.0-beta");

    await expect(check()).resolves.toBe(
      "The current migrations upgrade v0.10.0.",
    );
  });

  it("with no release tag, says so and passes", async () => {
    await repository.commitMigrations([first]);

    await expect(check()).resolves.toBe(
      "There is no earlier release, so there is nothing to upgrade.",
    );
    expect(start).not.toHaveBeenCalled();
  });

  it("a shallow clone fails and says how to fetch the tags", async () => {
    await release();
    await repository.commitMigrations([first, second, added]);

    const { status, output } = runBuiltCommand(
      "test/upgrade.js",
      process.env,
      repository.cloneShallow(),
    );

    expect(status).toBe(1);
    expect(output).toContain(
      "test:upgrade failed: This clone does not have the full history, so the previous release is unknown. Run: git fetch --unshallow --tags",
    );
    expect(output).not.toContain("no earlier release");
  });

  it("a release without a migrations folder counts as an empty database", async () => {
    await repository.commitFile("README.md");
    repository.tagRelease("v0.1.0");
    await repository.commitMigrations([first]);

    await expect(check()).resolves.toBe(
      "The current migrations upgrade v0.1.0.",
    );
  });

  it("leaves the checkout unchanged and removes its container", async () => {
    await release();
    await repository.commitMigrations([first, second, added]);
    const passing = repository.snapshot();

    await check();

    expect(repository.snapshot()).toEqual(passing);

    await repository.commitMigrations([second]);
    const failing = repository.snapshot();

    await expect(check()).rejects.toThrow("was removed");

    expect(repository.snapshot()).toEqual(failing);
    expect(containerUris).toHaveLength(2);
    await expectNoContainers();
  });
});
