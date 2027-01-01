import {
  platformSessionRoute,
  type RouteDescription,
  type RouteResult,
} from "@fiscus-os/contracts";
import { redirect } from "react-router";
import { callApi, type RequestArguments } from "../../api/call-api.js";
import { PLATFORM_HOME } from "./constants/platform.js";
import { isNotSignedIn } from "./helpers/is-not-signed-in.js";
import { signInPrompt } from "./sign-in-prompt.js";

/**
 * Calls a route for a form on a platform page. If the session has ended, asks
 * the person to sign in again over the form, and then sends it. Use it in an
 * action, for every change.
 *
 * Only a request refused with `not_signed_in` is sent again. The API refuses it
 * before doing anything, so nothing is done twice.
 */
export const callForPageUser = async <Route extends RouteDescription>(
  route: Route,
  ...request: RequestArguments<Route>
): Promise<RouteResult<Route>> => {
  const { userId } = signInPrompt;
  for (;;) {
    try {
      // Someone else can have signed in, here or in another tab.
      const { user } = await callApi(platformSessionRoute);
      if (user.id !== userId) throw redirect(PLATFORM_HOME);
      return await callApi(route, ...request);
    } catch (error) {
      if (!isNotSignedIn(error) || !(await signInPrompt.ask())) throw error;
    }
  }
};
