import type { IncomingMessage } from "node:http";
import { HEAD_HANDLERS } from "../constants/request.js";

export type RoutedRequest = IncomingMessage & {
  route?: { path: string; methods: Record<string, boolean> };
};

export const findRoutePattern = ({
  method,
  route,
}: RoutedRequest): string | undefined => {
  // Express names a route with a matching path for HEAD, even if it has only POST.
  const isHandled =
    method !== "HEAD" || HEAD_HANDLERS.some((name) => route?.methods[name]);
  return isHandled ? route?.path : undefined;
};
