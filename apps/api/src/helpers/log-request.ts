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
  const writeEntry = () => {
    const status = response.statusCode;
    const level = status >= 500 ? "error" : "info";
    logger[level]("Request ended", {
      method: request.method,
      route: findRoutePattern(request),
      status,
      durationMs: Math.round(performance.now() - startedAt),
    });
  };
  // Bound, because the event can be emitted outside the request's log context.
  response.once("finish", AsyncLocalStorage.bind(writeEntry));
  next();
};
