import { describe, expect, it } from "vitest";
import { clientErrorFormat, errorFormat, ERRORS } from "./index.js";
import { ERROR_WITHOUT_ID } from "./test/constants/error.js";

describe("error format", () => {
  const error = {
    ...ERROR_WITHOUT_ID,
    requestId: "7f9c2a10-0000-4000-8000-000000000000",
  };

  it("gives every code its status and message", () => {
    expect(ERRORS).toStrictEqual({
      invalid_request: {
        status: 400,
        message: "The request is not valid. Check it and try again.",
      },
      not_signed_in: { status: 401, message: "Sign in to continue." },
      sign_in_failed: {
        status: 401,
        message:
          "The email address or password is wrong. Check them and try again.",
      },
      wrong_password: {
        status: 403,
        message: "Your password is wrong. Check it and try again.",
      },
      forbidden: { status: 403, message: "You do not have access to this." },
      cross_site_request: {
        status: 403,
        message:
          "This request came from another site. Open fiscusOS and try there.",
      },
      not_found: {
        status: 404,
        message: "Nothing was found at this address.",
      },
      email_in_use: {
        status: 409,
        message:
          "Someone with this email address already exists. Use another address.",
      },
      last_admin: {
        status: 409,
        message:
          "This is the only active platform admin. Make someone else an admin first.",
      },
      user_changed: {
        status: 409,
        message:
          "This is not possible for the user as they are now. Reload the page to see what changed.",
      },
      link_not_valid: {
        status: 410,
        message:
          "This link has expired, was already used or was replaced by a newer one. Ask for a new one.",
      },
      request_too_large: {
        status: 413,
        message: "The request is too large. Send less data.",
      },
      too_many_attempts: {
        status: 429,
        message: "Too many attempts. Wait a minute, then try again.",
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
    expect(clientErrorFormat.safeParse(ERROR_WITHOUT_ID).success).toBe(false);
  });
});
