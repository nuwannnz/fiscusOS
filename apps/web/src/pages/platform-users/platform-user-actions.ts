import {
  platformChangeRoleRoute,
  platformDeactivateUserRoute,
  platformInviteUserRoute,
  platformResendInvitationRoute,
} from "@fiscus-os/contracts";
import { redirect, type ActionFunctionArgs } from "react-router";
import { returnFailure } from "../../api/helpers/return-failure.js";
import { callForPageUser } from "../platform/call-for-page-user.js";
import {
  PLATFORM_HOME,
  PLATFORM_USERS,
} from "../platform/constants/platform.js";
import type { PlatformUser } from "../platform/load-platform-user.js";
import { signInPrompt } from "../platform/sign-in-prompt.js";

const readRole = (form: FormData) =>
  String(form.get("role")) as PlatformUser["role"];

const showInvitation = ({ id, isSent }: { id: string; isSent: boolean }) =>
  redirect(
    `${PLATFORM_USERS}/${id}?invitation=${isSent ? "sent" : "not-sent"}`,
  );

// An admin who changed their own access may no longer see the list.
const leavePage = (id: string) =>
  redirect(id === signInPrompt.userId ? PLATFORM_HOME : PLATFORM_USERS);

export const inviteUser = async ({ request }: ActionFunctionArgs) => {
  const form = await request.formData();
  const body = {
    name: String(form.get("name")),
    email: String(form.get("email")),
    role: readRole(form),
    currentPassword: String(form.get("currentPassword")),
  };
  return returnFailure(async () =>
    showInvitation(await callForPageUser(platformInviteUserRoute, { body })),
  );
};

export const resendInvitation = async ({
  request,
  params,
}: ActionFunctionArgs) => {
  const form = await request.formData();
  const parameters = { id: String(params.id) };
  const body = { currentPassword: String(form.get("currentPassword")) };
  return returnFailure(async () =>
    showInvitation(
      await callForPageUser(platformResendInvitationRoute, {
        parameters,
        body,
      }),
    ),
  );
};

export const changeRole = async ({ request, params }: ActionFunctionArgs) => {
  const form = await request.formData();
  const id = String(params.id);
  const body = {
    role: readRole(form),
    currentPassword: String(form.get("currentPassword")),
  };
  return returnFailure(async () => {
    await callForPageUser(platformChangeRoleRoute, {
      parameters: { id },
      body,
    });
    return leavePage(id);
  });
};

export const deactivateUser = async ({
  request,
  params,
}: ActionFunctionArgs) => {
  const form = await request.formData();
  const id = String(params.id);
  const body = { currentPassword: String(form.get("currentPassword")) };
  return returnFailure(async () => {
    await callForPageUser(platformDeactivateUserRoute, {
      parameters: { id },
      body,
    });
    return leavePage(id);
  });
};
