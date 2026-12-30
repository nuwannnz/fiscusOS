import assert from "node:assert/strict";
import { findViolations } from "./find-violations.mjs";

const assertViolations = async (expected, filePath, samples) => {
  for (const code of samples) {
    assert.deepEqual(
      await findViolations(code, filePath),
      expected,
      `${filePath}: ${code}`,
    );
  }
};

export const assertRejected = (ruleId, filePath, ...samples) =>
  assertViolations([ruleId], filePath, samples);

export const assertAccepted = (filePath, ...samples) =>
  assertViolations([], filePath, samples);
