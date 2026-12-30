import assert from "node:assert/strict";
import { test } from "node:test";
import { findViolations } from "./helpers/find-violations.mjs";

const lint = (code) => findViolations(code, "packages/core/src/sample.ts");

const assertRejected = async (...samples) => {
  for (const code of samples) {
    assert.deepEqual(
      await lint(code),
      ["fiscus-os/no-single-letter-names"],
      code,
    );
  }
};

const assertAccepted = async (...samples) => {
  for (const code of samples) assert.deepEqual(await lint(code), [], code);
};

test("rejects a single-letter variable", () =>
  assertRejected("let x = 1;", "const { x } = point;"));

test("rejects a single-letter loop counter", () =>
  assertRejected(
    "for (let i = 0; i < 3; i += 1) {}",
    "for (const x of items) {}",
  ));

test("rejects a single-letter callback parameter", () =>
  assertRejected("items.map((x) => x);"));

test("rejects a single-letter caught error", () =>
  assertRejected("try { run(); } catch (e) { report(e); }"));

test("rejects a single-letter type parameter", () =>
  assertRejected(
    "function first<T>(items: T[]) { return items[0]; }",
    "type Flags = { [K in Keys]: boolean };",
  ));

test("rejects an underscore on its own", () =>
  assertRejected("items.map((_) => 1);"));

test("accepts a single-letter property name", () =>
  assertAccepted(
    "const point = { x: width, y() {} };",
    "point.x = point.y;",
    "interface Point { x: number; }",
    "class Point { x = 0; y() {} }",
    "const { x: width } = point;",
  ));

test("accepts longer names", () =>
  assertAccepted("items.map((item) => item);", "let id: Id<Value>;"));
