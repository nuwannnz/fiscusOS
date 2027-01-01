import { expect, it } from "vitest";
import { readCookie } from "./read-cookie.js";

it.each([
  ["the only cookie", "session=one", "one"],
  ["a cookie among others", "theme=dark; session=one; other=two", "one"],
  ["a value with an equals sign", "session=a=b", "a=b"],
  ["no cookie of that name", "my-session=one; sessions=two", undefined],
  ["no cookies", undefined, undefined],
])("reads %s", (_name, header, expected) => {
  expect(readCookie(header, "session")).toBe(expected);
});
