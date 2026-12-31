import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { REQUEST_ID_HEADER } from "../constants/request.js";

export const assignRequestId = (
  _request: IncomingMessage,
  response: ServerResponse,
  next: () => void,
) => {
  response.setHeader(REQUEST_ID_HEADER, randomUUID());
  next();
};
