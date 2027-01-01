import { platformRequestPasswordResetRoute } from "@fiscus-os/contracts";
import type { ActionFunctionArgs } from "react-router";
import { callApi } from "../../api/call-api.js";
import { returnFailure } from "../../api/helpers/return-failure.js";

export const requestPasswordReset = async ({ request }: ActionFunctionArgs) => {
  const email = String((await request.formData()).get("email"));
  return returnFailure(async () => {
    await callApi(platformRequestPasswordResetRoute, { body: { email } });
    return "requested" as const;
  });
};
