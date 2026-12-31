import type { ServerResponse } from "node:http";
import { ERRORS, type errorFormat } from "@fiscus-os/contracts";
import { ApiError } from "@fiscus-os/contracts/nest";
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  type HttpServer,
} from "@nestjs/common";
import type { z } from "zod";
import { REQUEST_ID_HEADER } from "../constants/request.js";

@Catch(ApiError)
export class ErrorFilter implements ExceptionFilter<ApiError> {
  constructor(private readonly adapter: HttpServer) {}

  catch({ code, fields }: ApiError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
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
