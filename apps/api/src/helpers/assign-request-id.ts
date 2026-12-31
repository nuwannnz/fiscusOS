import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { runWithLogContext } from "@fiscus-os/logger";
import { REQUEST_ID_HEADER } from "../constants/request.js";

export const assignRequestId = (
  _request: IncomingMessage,
  response: ServerResponse,
  next: () => void,
) => {
  const requestId = randomUUID();
  response.setHeader(REQUEST_ID_HEADER, requestId);
  runWithLogContext(requestId, next);
};
