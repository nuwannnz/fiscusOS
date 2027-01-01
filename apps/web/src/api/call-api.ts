import type {
  RouteDescription,
  RouteRequest,
  RouteResult,
} from "@fiscus-os/contracts";
import { ApiFailure } from "./api-failure.js";
import { REQUEST_ID_HEADER } from "./constants/request-id.js";
import { buildAddress, type RequestValues } from "./helpers/build-address.js";
import { readAnswer } from "./helpers/read-answer.js";

export type RequestArguments<Route extends RouteDescription> =
  keyof RouteRequest<Route> extends never ? [] : [request: RouteRequest<Route>];

/** Calls a described route. Fails with an `ApiFailure`. */
export const callApi = async <Route extends RouteDescription>(
  route: Route,
  ...[request]: RequestArguments<Route>
): Promise<RouteResult<Route>> => {
  const { parameters, query, body } = (request ?? {}) as {
    parameters?: RequestValues;
    query?: RequestValues;
    body?: unknown;
  };
  const address = buildAddress(route, parameters, query);
  const init = {
    method: route.method,
    ...(route.body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  };
  const response = await fetch(address, init).catch((error: unknown) => {
    throw ApiFailure.fromClient("unreachable", error);
  });
  try {
    return (await readAnswer(route, response)) as RouteResult<Route>;
  } catch (error) {
    if (error instanceof ApiFailure) throw error;
    const requestId = response.headers.get(REQUEST_ID_HEADER) ?? undefined;
    throw ApiFailure.fromClient("unexpected_response", error, requestId);
  }
};
