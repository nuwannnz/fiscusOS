import { describe, expect, it } from "vitest";
import { ERRORS, type ErrorCode } from "../index.js";
import { ApiError } from "./index.js";

describe("ApiError", () => {
  it("accepts every code in the list", () => {
    const codes = Object.keys(ERRORS) as ErrorCode[];

    expect(codes.map((code) => new ApiError(code).code)).toStrictEqual(codes);
  });

  it("does not compile with another code", () => {
    // @ts-expect-error: the code is not in the list
    const error = new ApiError("unlisted");

    expect(error).toBeInstanceOf(Error);
  });
});
