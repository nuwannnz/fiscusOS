import { platformUsersRoute, type RouteResult } from "@fiscus-os/contracts";
import type { LoaderFunctionArgs } from "react-router";
import { callApi } from "../../api/call-api.js";

export type ManagedUser = RouteResult<
  typeof platformUsersRoute
>["users"][number];

export const loadPlatformUsers = async (): Promise<ManagedUser[]> =>
  (await callApi(platformUsersRoute)).users;

export const loadManagedUser = async ({
  params,
}: LoaderFunctionArgs): Promise<ManagedUser> => {
  const user = (await loadPlatformUsers()).find(({ id }) => id === params.id);
  if (!user) throw new Response(null, { status: 404 });
  return user;
};
