import { PROJECT_BOUNDARIES } from "../constants/rule-ids.mjs";
import { assertSampleRejected } from "./assert-sample.mjs";

export const assertBoundaryRejected = (filePath, ...samples) =>
  assertSampleRejected(PROJECT_BOUNDARIES, filePath, ...samples);
