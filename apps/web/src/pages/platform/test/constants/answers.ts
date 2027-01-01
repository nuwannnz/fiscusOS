import { ERRORS, type ErrorCode } from "@fiscus-os/contracts";
import type { Answer } from "../../../../api/test/helpers/answer-in-turn.js";

export const NO_CONTENT: Answer = { status: 204 };

export const SIGNED_IN: Answer = {
  status: 200,
  body: { user: { name: "Ada", role: "platform-admin" } },
};

export const fail = (code: ErrorCode): Answer => ({
  status: ERRORS[code].status,
  body: { code, message: ERRORS[code].message, requestId: "request-1" },
});
