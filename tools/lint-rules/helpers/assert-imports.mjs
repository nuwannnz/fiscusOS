import { MODULE_LAYERS } from "../constants/rule-ids.mjs";
import {
  assertSampleAccepted,
  assertSampleRejected,
} from "./assert-sample.mjs";

const toImports = (specifiers) =>
  specifiers.map((specifier) => `import "${specifier}";`);

export const assertImportsAccepted = (filePath, ...specifiers) =>
  assertSampleAccepted(filePath, ...toImports(specifiers));

export const assertImportsRejected = (filePath, ...specifiers) =>
  assertSampleRejected(MODULE_LAYERS, filePath, ...toImports(specifiers));
