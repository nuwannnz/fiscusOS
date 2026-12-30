import assert from "node:assert/strict";
import { readFile, rm, writeFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import {
  CONFLICT_PROJECT,
  HEALTHY_MESSAGE,
  HOST_MARKER,
  PROJECT,
  ROOT,
} from "./constants/dev-environment.mjs";
import {
  compose,
  run,
  startDev,
  stopDev,
  testEnvironment,
} from "./helpers/compose.mjs";
import { occupyPort } from "./helpers/find-free-port.mjs";

let env;
let dev;

const readConfig = async () =>
  JSON.parse(await compose(env, "config", "--format", "json"));

const query = async (sql) => {
  const psql = ["psql", "--username=postgres", "--tuples-only", "--no-align"];
  const args = ["exec", "-T", "postgres", ...psql, "--command", sql];
  return (await compose(env, ...args)).trim();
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
    ["api healthy", "postgres healthy", "web healthy"],
  );
});

test("starts services in order", async () => {
  const { services } = await readConfig();
  assert.equal(services.api.depends_on.postgres.condition, "service_healthy");
  assert.equal(services.web.depends_on.api.condition, "service_healthy");
});

test("answers the API health check", async () => {
  const response = await fetch(`http://127.0.0.1:${env.API_PORT}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("serves the web page", async () => {
  const origin = `http://127.0.0.1:${env.WEB_PORT}`;
  const page = await (await fetch(`${origin}/`)).text();
  assert.match(page, /<div id="root">/);
  assert.equal((await fetch(`${origin}/src/main.tsx`)).status, 200);
});

test("runs Postgres 19", async () => {
  assert.match(await query("SHOW server_version_num"), /^19/);
});

test("opens every port only to the local machine", async () => {
  const { services } = await readConfig();
  const ports = Object.values(services).flatMap((service) => service.ports);
  assert.deepEqual(
    ports.map((port) => port.host_ip),
    ["127.0.0.1", "127.0.0.1", "127.0.0.1"],
  );
});

test("uses exact image versions", async () => {
  const { services } = await readConfig();
  assert.match(services.postgres.image, /^postgres:19\.\d+(-[a-z]+)?$/);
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

test("keeps Postgres data after stopping and starting", async () => {
  await query("CREATE TABLE kept (word text); INSERT INTO kept VALUES ('yes')");
  await stopDev(dev.process);
  await run(env, "pnpm", "dev:down");
  dev = await startDev(env);
  assert.equal(await query("SELECT word FROM kept"), "yes");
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
