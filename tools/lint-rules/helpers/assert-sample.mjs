import assert from "node:assert/strict";
import { lintSample } from "./lint-sample.mjs";

// Both boundary rules may report, so a rejection only has to include the ID.
export const assertSampleRejected = async (ruleId, filePath, ...samples) => {
  for (const code of samples) {
    const ruleIds = await lintSample(code, filePath);
    assert.ok(ruleIds.includes(ruleId), `${filePath}: ${code} -> ${ruleIds}`);
  }
};

export const assertSampleAccepted = async (filePath, ...samples) => {
  for (const code of samples) {
    assert.deepEqual(
      await lintSample(code, filePath),
      [],
      `${filePath}: ${code}`,
    );
  }
};
