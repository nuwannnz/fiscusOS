import { ERRORS, type ErrorCode } from "@fiscus-os/contracts";
import { expect } from "vitest";

export const assertError = async (
  response: Response,
  code: ErrorCode,
  fields?: string[],
) => {
  expect(response.status).toBe(ERRORS[code].status);
  expect(await response.json()).toStrictEqual({
    code,
    message: ERRORS[code].message,
    requestId: response.headers.get("X-Request-Id"),
    ...(fields && {
      fields: fields.map((field) => ({ field, message: expect.any(String) })),
    }),
  });
};
