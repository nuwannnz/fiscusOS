import {
  platformSignInRoute,
  platformSignOutRoute,
} from "@fiscus-os/contracts";
import { redirect, type ActionFunctionArgs } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { callApi } from "../../api/call-api.js";
import { isNotSignedIn } from "./helpers/is-not-signed-in.js";
import { PLATFORM_HOME, PLATFORM_SIGN_IN } from "./constants/platform.js";

/** Returns a failure to the form, so that the page and what was typed stay. */
export const signIn = async ({ request }: ActionFunctionArgs) => {
  const form = await request.formData();
  const email = String(form.get("email"));
  const password = String(form.get("password"));
  try {
    await callApi(platformSignInRoute, { body: { email, password } });
  } catch (error) {
    if (error instanceof ApiFailure) return error;
    throw error;
  }
  return redirect(PLATFORM_HOME);
};

export const signOut = async () => {
  try {
    await callApi(platformSignOutRoute);
  } catch (error) {
    // The session had already ended, which is what was asked for.
    if (isNotSignedIn(error)) return redirect(PLATFORM_SIGN_IN);
    if (error instanceof ApiFailure) return error;
    throw error;
  }
  return redirect(PLATFORM_SIGN_IN);
};
