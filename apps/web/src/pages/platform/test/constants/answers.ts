import { ERRORS, type ErrorCode } from "@fiscus-os/contracts";
import type { Answer } from "../../../../api/test/helpers/answer-in-turn.js";

export const NO_CONTENT: Answer = { status: 204 };

export const signedInAs = (name: string): Answer => ({
  status: 200,
  body: { user: { id: `id-of-${name}`, name, role: "platform-admin" } },
});

export const SIGNED_IN = signedInAs("Ada");

export const fail = (code: ErrorCode): Answer => ({
  status: ERRORS[code].status,
  body: { code, message: ERRORS[code].message, requestId: "request-1" },
});

/** Long enough to be chosen. */
export const PASSWORD = "correct horse battery";
