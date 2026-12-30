import { test } from "node:test";
import { NO_SINGLE_LETTER_NAMES } from "./constants/rule-ids.mjs";
import { ORDINARY_FILE } from "./constants/sample-files.mjs";
import {
  assertAccepted,
  assertRejected,
} from "./helpers/assert-violations.mjs";

test("rejects a single-letter variable", () =>
  assertRejected(
    NO_SINGLE_LETTER_NAMES,
    ORDINARY_FILE,
    "let x = 1;",
    "const { x } = point;",
  ));

test("rejects a single-letter loop counter", () =>
  assertRejected(
    NO_SINGLE_LETTER_NAMES,
    ORDINARY_FILE,
    "for (let i = 0; i < 3; i += 1) {}",
    "for (const x of items) {}",
  ));

test("rejects a single-letter callback parameter", () =>
  assertRejected(
    NO_SINGLE_LETTER_NAMES,
    ORDINARY_FILE,
    "items.map((x) => x);",
  ));

test("rejects a single-letter caught error", () =>
  assertRejected(
    NO_SINGLE_LETTER_NAMES,
    ORDINARY_FILE,
    "try { run(); } catch (e) { report(e); }",
  ));

test("rejects a single-letter type parameter", () =>
  assertRejected(
    NO_SINGLE_LETTER_NAMES,
    ORDINARY_FILE,
    "function first<T>(items: T[]) { return items[0]; }",
    "type Flags = { [K in Keys]: boolean };",
  ));

test("rejects an underscore on its own", () =>
  assertRejected(
    NO_SINGLE_LETTER_NAMES,
    ORDINARY_FILE,
    "items.map((_) => 1);",
  ));

test("accepts a single-letter property name", () =>
  assertAccepted(
    ORDINARY_FILE,
    "const point = { x: width, y() {} };",
    "point.x = point.y;",
    "interface Point { x: number; }",
    "class Point { x = 0; y() {} }",
    "const { x: width } = point;",
  ));

test("accepts longer names", () =>
  assertAccepted(
    ORDINARY_FILE,
    "items.map((item) => item);",
    "let id: Id<Value>;",
  ));
