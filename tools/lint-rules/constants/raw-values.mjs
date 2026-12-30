import ts from "typescript";

export const RAW_VALUE_FILES = [
  "packages/modules/*/src/{domain,application}/**/*.{ts,mts,cts,tsx}",
];

export const VALUE_OBJECT_FILES = [
  "packages/modules/*/src/domain/value-objects/**",
];

export const SUGGESTIONS = {
  string: "AccountCode or Description",
  number: "Quantity or LineCount",
  bigint: "Money",
};

export const RAW_TYPE_FLAGS = [
  [ts.TypeFlags.String, "string"],
  [ts.TypeFlags.TemplateLiteral, "string"],
  [ts.TypeFlags.StringMapping, "string"],
  [ts.TypeFlags.Number, "number"],
  [ts.TypeFlags.BigInt, "bigint"],
];

export const HIDDEN_MODIFIERS =
  ts.ModifierFlags.Private | ts.ModifierFlags.Protected;
