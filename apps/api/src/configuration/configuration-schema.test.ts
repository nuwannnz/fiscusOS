import { expect, it } from "vitest";
import { configurationSchema } from "./configuration-schema.js";

const { TRUSTED_PROXIES } = configurationSchema.shape;

it.each([
  [undefined, []],
  ["10.0.0.1", ["10.0.0.1"]],
  ["10.0.0.0/8, fd00::/8,::1", ["10.0.0.0/8", "fd00::/8", "::1"]],
])("reads the trusted proxies %s", (text, expected) => {
  expect(TRUSTED_PROXIES.parse(text)).toEqual(expected);
});

it.each(["true", "1", "10.0.0.0/99", "10.0.0.1 10.0.0.2"])(
  "refuses %s as trusted proxies",
  (text) => {
    expect(() => TRUSTED_PROXIES.parse(text)).toThrow("Expected IP addresses");
  },
);
