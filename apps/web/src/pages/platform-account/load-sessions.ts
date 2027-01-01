import { platformSessionsRoute, type RouteResult } from "@fiscus-os/contracts";
import { callApi } from "../../api/call-api.js";

export type OwnSession = RouteResult<
  typeof platformSessionsRoute
>["sessions"][number];

export const loadSessions = async (): Promise<OwnSession[]> =>
  (await callApi(platformSessionsRoute)).sessions;
