import {
  platformChangePasswordRoute,
  platformEndSessionRoute,
} from "@fiscus-os/contracts";
import type { ActionFunctionArgs } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { returnFailure } from "../../api/helpers/return-failure.js";
import { callForPageUser } from "../platform/call-for-page-user.js";

export const changePassword = async ({ request }: ActionFunctionArgs) => {
  const form = await request.formData();
  const body = {
    currentPassword: String(form.get("currentPassword")),
    newPassword: String(form.get("newPassword")),
  };
  return returnFailure(async () => {
    await callForPageUser(platformChangePasswordRoute, { body });
    return "changed" as const;
  });
};

export const endSession = async ({ params }: ActionFunctionArgs) => {
  const parameters = { id: String(params.id) };
  return returnFailure(async () => {
    try {
      await callForPageUser(platformEndSessionRoute, { parameters });
    } catch (error) {
      // It had already ended, which is what was asked for.
      const isGone = error instanceof ApiFailure && error.code === "not_found";
      if (!isGone) throw error;
    }
    return "ended" as const;
  });
};
