import assert from "node:assert/strict";
import { appendFile, readFile, rm, writeFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import {
  API_STARTED_MESSAGE,
  CONFLICT_PROJECT,
  HEALTHY_MESSAGE,
  HOST_MARKER,
  PROJECT,
  ROOT,
  SAVE_DELAYS_MILLISECONDS,
} from "./constants/dev-environment.mjs";
import { LOCAL_PASSWORD, LOCAL_USERS } from "./constants/local-users.mjs";
import {
  compose,
  run,
  startDev,
  stopDev,
  testEnvironment,
} from "./helpers/compose.mjs";
import { occupyPort } from "./helpers/find-free-port.mjs";
import { waitFor } from "./helpers/wait-for.mjs";

let env;
let dev;

const readConfig = async () =>
  JSON.parse(await compose(env, "config", "--format", "json"));

const query = async (sql, database = "postgres") => {
  const psql = ["psql", "--username=postgres", "--tuples-only", "--no-align"];
  psql.push(`--dbname=${database}`);
  const args = ["exec", "-T", "postgres", ...psql, "--command", sql];
  return (await compose(env, ...args)).trim();
};

const assertMigrated = async () => {
  const journal = new URL("packages/db/migrations/meta/_journal.json", ROOT);
  const { entries } = JSON.parse(await readFile(journal, "utf8"));
  const sql = "SELECT count(*) FROM drizzle.__drizzle_migrations";
  assert.equal(await query(sql, "fiscus_os"), String(entries.length));
};

const checkHealth = () => fetch(`http://127.0.0.1:${env.API_PORT}/health`);

// The first sync of files restarts Vite, which refuses requests for a moment.
const readWeb = async (path) => {
  let text;
  await waitFor(async () => {
    const response = await fetch(`http://127.0.0.1:${env.WEB_PORT}${path}`);
    text = await response.text();
    return response.ok;
  });
  return text;
};

const countApiStarts = async () => {
  const logs = await compose(env, "logs", "--no-log-prefix", "api");
  return logs.split(API_STARTED_MESSAGE).length - 1;
};

const apiLogged = async (message) =>
  (await compose(env, "logs", "--no-log-prefix", "api")).includes(message);

const waitForRestart = async (starts) => {
  await waitFor(async () => (await countApiStarts()) > starts);
  await waitFor(async () => (await checkHealth()).ok);
};

const removeProject = (projectEnv) =>
  compose(projectEnv, "down", "--volumes", "--rmi", "local");

before(async () => {
  env = await testEnvironment(PROJECT);
  await writeFile(HOST_MARKER, "");
  dev = await startDev(env);
});

after(async () => {
  await rm(HOST_MARKER, { force: true });
  await stopDev(dev?.process);
  await removeProject(env);
});

test("reports when all services are healthy", async () => {
  assert.ok(dev.output.includes(`\n${HEALTHY_MESSAGE}`));
  const lines = (await compose(env, "ps", "--format", "json")).trim();
  const services = lines.split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(
    services.map(({ Service, Health }) => `${Service} ${Health}`).sort(),
    ["api healthy", "mail healthy", "postgres healthy", "web healthy"],
  );
});

test("the database is migrated when pnpm dev reports healthy", async () => {
  await assertMigrated();
});

test("starts services in order", async () => {
  const { services } = await readConfig();
  assert.equal(
    services.migrate?.depends_on.postgres.condition,
    "service_healthy",
  );
  assert.equal(
    services.api.depends_on.migrate?.condition,
    "service_completed_successfully",
  );
  assert.equal(services.api.depends_on.postgres.condition, "service_healthy");
  assert.equal(services.web.depends_on.api.condition, "service_healthy");
});

test("answers the API health check", async () => {
  const response = await checkHealth();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("serves the web page", async () => {
  assert.match(await readWeb("/"), /<div id="root">/);
  assert.match(await readWeb("/src/main.tsx"), /createRoot/);
});

test("the web page's address also answers for the API", async () => {
  const status = JSON.parse(await readWeb("/v1/status"));
  assert.deepEqual(status, { database: "available" });
});

test("the seeded local users can sign in", async () => {
  const sessions = `http://127.0.0.1:${env.API_PORT}/v1/platform/sessions`;
  for (const { email, name, role } of LOCAL_USERS) {
    const signIn = await fetch(sessions, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: LOCAL_PASSWORD }),
    });
    assert.equal(signIn.status, 204);
    const [cookie] = signIn.headers.getSetCookie();
    const response = await fetch(`${sessions}/current`, {
      headers: { Cookie: cookie.split(";")[0] },
    });
    const { user } = await response.json();
    assert.deepEqual([user.name, user.role], [name, role]);
  }
});

test("seeding again keeps a local user's changes", async () => {
  const read = () =>
    query("SELECT name FROM platform_users ORDER BY email", "fiscus_os");
  await query(
    "UPDATE platform_users SET name = 'Changed' WHERE role = 'platform-admin'",
    "fiscus_os",
  );
  await run(env, "pnpm", "dev:seed");
  assert.equal(await read(), "Changed\nLocal Staff");
});

test("runs Postgres 19", async () => {
  assert.match(await query("SHOW server_version_num"), /^19/);
});

test("opens every port only to the local machine", async () => {
  const { services } = await readConfig();
  const ports = Object.values(services).flatMap(
    (service) => service.ports ?? [],
  );
  assert.deepEqual(
    ports.map((port) => port.host_ip),
    ["127.0.0.1", "127.0.0.1", "127.0.0.1", "127.0.0.1"],
  );
});

test("uses exact image versions", async () => {
  const { services } = await readConfig();
  assert.match(services.postgres.image, /^postgres:19\.\d+(-[a-z]+)?$/);
  assert.match(services.mail.image, /^axllent\/mailpit:v\d+\.\d+\.\d+$/);
  const dockerfile = await readFile(new URL("Dockerfile.dev", ROOT), "utf8");
  assert.match(dockerfile, /^FROM node:\d+\.\d+\.\d+-[a-z-]+$/m);
});

test("keeps host dependencies out of the containers", async () => {
  for (const service of ["api", "web"]) {
    const args = ["exec", "-T", service, "ls", "-A", "/workspace/node_modules"];
    const files = await compose(env, ...args);
    assert.ok(files.includes(".pnpm"));
    assert.ok(!files.includes(".host-only-marker"));
  }
});

for (const name of [
  "contracts",
  "db",
  "logger",
  "modules/identity",
  "modules/system",
]) {
  test(`restarts the API after a change in packages/${name}`, async () => {
    const source = new URL(`packages/${name}/src/index.ts`, ROOT);
    const original = await readFile(source, "utf8");
    let starts = await countApiStarts();
    try {
      await writeFile(source, `${original}// Changed by the reload test.\n`);
      await waitForRestart(starts);
      starts = await countApiStarts();
    } finally {
      await writeFile(source, original);
    }
    // Otherwise the next package's test could count this restart as its own.
    await waitForRestart(starts);
  });
}

test("reloads an API file saved while packages/db is rebuilding", async () => {
  const database = new URL("packages/db/src/index.ts", ROOT);
  const api = new URL("apps/api/src/main.ts", ROOT);
  const originalDatabase = await readFile(database, "utf8");
  const originalApi = await readFile(api, "utf8");
  try {
    for (const milliseconds of SAVE_DELAYS_MILLISECONDS) {
      const message = `saved after ${milliseconds} ms`;
      await appendFile(database, `console.log("database ${message}");\n`);
      await delay(milliseconds);
      await appendFile(api, `console.log("api ${message}");\n`);
      await waitFor(() => apiLogged(`api ${message}`));
    }
    await waitFor(async () => (await checkHealth()).ok);
  } finally {
    await writeFile(database, originalDatabase);
    await writeFile(api, originalApi);
  }
});

test("keeps Postgres data after stopping and starting", async () => {
  await query("CREATE TABLE kept (word text); INSERT INTO kept VALUES ('yes')");
  await stopDev(dev.process);
  await run(env, "pnpm", "dev:down");
  dev = await startDev(env);
  assert.equal(await query("SELECT word FROM kept"), "yes");
});

test("migrates a volume that existed before migrations", async () => {
  await query("DROP DATABASE fiscus_os WITH (FORCE)");
  await query(
    "DROP ROLE fiscus_migration, fiscus_application, fiscus_platform",
  );
  await stopDev(dev.process);
  await run(env, "pnpm", "dev:down");
  dev = await startDev(env);
  await assertMigrated();
  assert.equal(await query("SELECT word FROM kept"), "yes");
});

// Leaves the main project broken, so no later test may use it.
test("does not start the API when migrating fails", async () => {
  await query("ALTER ROLE fiscus_migration CREATEDB");
  await stopDev(dev.process);
  await run(env, "pnpm", "dev:down");
  await assert.rejects(startDev(env), /exited with code [1-9]/);
  const args = ["ps", "--services", "--status", "running"];
  const running = (await compose(env, ...args)).split("\n");
  assert.ok(running.includes("postgres"));
  assert.ok(!running.includes("api"));
});

test("names the port that is in use", async () => {
  const conflictEnv = await testEnvironment(CONFLICT_PROJECT);
  const { port, server } = await occupyPort();
  try {
    await assert.rejects(
      startDev({ ...conflictEnv, POSTGRES_PORT: port }),
      new RegExp(`exited with code [1-9][\\s\\S]*${port}`),
    );
  } finally {
    server.close();
    await removeProject(conflictEnv);
  }
});
