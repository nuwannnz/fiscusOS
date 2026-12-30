import { expect, test } from "vitest";
import { BUILD_FAILURE, SERVICES } from "../constants/test-services.js";
import { fakeCompose } from "./fake-compose.js";
import { startCompose } from "./start-compose.js";

test("starts and stops Compose when nothing is running", () => {
  const { calls, compose } = fakeCompose([]);

  const stop = startCompose(compose);
  expect(calls).toEqual(["up --build --wait"]);

  stop();
  expect(calls).toEqual(["up --build --wait", "down"]);
});

test("leaves Compose running when it was already running", () => {
  const { calls, compose } = fakeCompose(SERVICES);

  startCompose(compose)();

  expect(calls).toEqual(["up --wait --no-recreate"]);
});

test("stops only the services it started", () => {
  const { calls, compose } = fakeCompose(["postgres"]);

  startCompose(compose)();

  expect(calls).toEqual([
    "up --build --wait --no-deps api web",
    "down api web",
  ]);
});

test("stops what it started when starting fails", () => {
  const { calls, compose } = fakeCompose([], { failsUp: true });

  expect(() => startCompose(compose)).toThrow(BUILD_FAILURE);
  expect(calls).toEqual(["up --build --wait", "down"]);
});
