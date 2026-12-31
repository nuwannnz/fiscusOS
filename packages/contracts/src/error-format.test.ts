import { describe, expect, it } from "vitest";
import { clientErrorFormat, errorFormat, ERRORS } from "./index.js";

const error = {
  code: "not_found",
  message: "Nothing was found at this address.",
  requestId: "7f9c2a10-0000-4000-8000-000000000000",
};

describe("error format", () => {
  it("gives every code its status and message", () => {
    expect(ERRORS).toStrictEqual({
      invalid_request: {
        status: 400,
        message: "The request is not valid. Check it and try again.",
      },
      not_found: {
        status: 404,
        message: "Nothing was found at this address.",
      },
      request_too_large: {
        status: 413,
        message: "The request is too large. Send less data.",
      },
      internal_error: {
        status: 500,
        message:
          "Something went wrong. Try again, and quote the request ID if it continues.",
      },
    });
  });

  it("refuses an unknown code in the format for the API", () => {
    const fields = [{ field: "body.name", message: "Required" }];

    expect(errorFormat.parse({ ...error, fields })).toStrictEqual({
      ...error,
      fields,
    });
    expect(errorFormat.safeParse({ ...error, code: "newer" }).success).toBe(
      false,
    );
  });

  it("accepts an unknown code in the form for clients", () => {
    const newer = { ...error, code: "newer" };

    expect(clientErrorFormat.parse(newer)).toStrictEqual(newer);
  });

  it("refuses an error without a request ID in the form for clients", () => {
    const { requestId: _requestId, ...withoutId } = error;

    expect(clientErrorFormat.safeParse(withoutId).success).toBe(false);
  });
});
