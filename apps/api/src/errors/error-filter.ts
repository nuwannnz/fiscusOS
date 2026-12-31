import type { ServerResponse } from "node:http";
import { ERRORS, type errorFormat } from "@fiscus-os/contracts";
import { logger } from "@fiscus-os/logger";
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  type HttpServer,
} from "@nestjs/common";
import type { z } from "zod";
import { REQUEST_ID_HEADER } from "../constants/request.js";
import { toApiError } from "./to-api-error.js";

@Catch()
export class ErrorFilter implements ExceptionFilter<unknown> {
  constructor(private readonly adapter: HttpServer) {}

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
    const { code, fields } = toApiError(error);
    if (code === "internal_error") logger.error("Request failed", { error });
    if (response.headersSent) {
      // Cutting it off shows the caller that the response is incomplete.
      if (!response.writableEnded) response.destroy();
      return;
    }
    const { status, message } = ERRORS[code];
    const body: z.infer<typeof errorFormat> = {
      code,
      message,
      requestId: String(response.getHeader(REQUEST_ID_HEADER)),
      ...(code === "invalid_request" && fields && { fields }),
    };
    this.adapter.reply(response, body, status);
  }
}
