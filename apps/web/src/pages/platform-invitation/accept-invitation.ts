import { platformAcceptInvitationRoute } from "@fiscus-os/contracts";
import { redirect, type ActionFunctionArgs } from "react-router";
import { callApi } from "../../api/call-api.js";
import { returnFailure } from "../../api/helpers/return-failure.js";
import { PLATFORM_SIGN_IN } from "../platform/constants/platform.js";

export const acceptInvitation = async ({ request }: ActionFunctionArgs) => {
  const form = await request.formData();
  const body = {
    secret: String(form.get("secret")),
    password: String(form.get("password")),
  };
  return returnFailure(async () => {
    await callApi(platformAcceptInvitationRoute, { body });
    return redirect(`${PLATFORM_SIGN_IN}?password=set`);
  });
};
