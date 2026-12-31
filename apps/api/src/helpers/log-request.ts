import { AsyncLocalStorage } from "node:async_hooks";
import type { ServerResponse } from "node:http";
import { logger } from "@fiscus-os/logger";
import { findRoutePattern, type RoutedRequest } from "./find-route-pattern.js";

export const logRequest = (
  request: RoutedRequest,
  response: ServerResponse,
  next: () => void,
) => {
  const startedAt = performance.now();
  // Stays empty if the response is not completed.
  let status: number | undefined;
  response.once("finish", () => (status = response.statusCode));
  const writeEntry = () => {
    const isError = status !== undefined && status >= 500;
    logger[isError ? "error" : "info"]("Request ended", {
      method: request.method,
      route: findRoutePattern(request),
      status,
      durationMs: Math.round(performance.now() - startedAt),
    });
  };
  // Bound, because the event can be emitted outside the request's log context.
  response.once("close", AsyncLocalStorage.bind(writeEntry));
  next();
};
