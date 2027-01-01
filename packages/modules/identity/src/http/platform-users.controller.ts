import {
  platformChangeRoleRoute,
  platformDeactivateUserRoute,
  platformInviteUserRoute,
  platformResendInvitationRoute,
  type RouteInputs,
  type RouteResult,
  platformUsersRoute,
} from "@fiscus-os/contracts";
import { ApiError, Route } from "@fiscus-os/contracts/nest";
import { Controller, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import {
  CheckPlatformPassword,
  NetworkAddress,
  Password,
} from "../application/check-platform-password.js";
import { InvalidValueError } from "../application/find-platform-session.js";
import {
  EmailAddress,
  InvitePlatformUser,
  PlatformUserName,
} from "../application/invite-platform-user.js";
import {
  ManagePlatformUsers,
  type PlatformUserChange,
  PlatformUserId,
} from "../application/manage-platform-users.js";
import { CODE_BY_REFUSAL } from "./constants/code-by-refusal.js";
import { readFields } from "./helpers/read-fields.js";
import { sessionOf } from "./helpers/session-of.js";
import type { PlatformRequest } from "./platform-request.js";

const readUserId = (text: string): PlatformUserId => {
  try {
    return PlatformUserId.from(text);
  } catch (error) {
    if (error instanceof InvalidValueError) throw new ApiError("not_found");
    throw error;
  }
};

@Controller()
export class PlatformUsersController {
  constructor(
    @Inject(ManagePlatformUsers)
    private readonly manageUsers: ManagePlatformUsers,
    @Inject(InvitePlatformUser)
    private readonly inviteUser: InvitePlatformUser,
    @Inject(CheckPlatformPassword)
    private readonly checkPassword: CheckPlatformPassword,
    @Inject(REQUEST) private readonly request: PlatformRequest,
  ) {}

  @Route(platformUsersRoute)
  async list(): Promise<RouteResult<typeof platformUsersRoute>> {
    const users = await this.manageUsers.list();
    return {
      users: users.map(({ id, name, email, status, role }) => ({
        id: id.toString(),
        name: name.toString(),
        email: email.toString(),
        status,
        role,
      })),
    };
  }

  @Route(platformInviteUserRoute)
  async invite({
    body,
  }: RouteInputs<typeof platformInviteUserRoute>): Promise<
    RouteResult<typeof platformInviteUserRoute>
  > {
    const { name, email } = readFields({
      name: () => PlatformUserName.from(body.name),
      email: () => EmailAddress.from(body.email),
    });
    await this.confirmPassword(body.currentPassword);
    const sent = await this.inviteUser.execute({
      name,
      email,
      role: body.role,
    });
    if (sent === "email_in_use") throw new ApiError("email_in_use");
    return { id: sent.userId.toString(), isSent: sent.isSent };
  }

  @Route(platformResendInvitationRoute)
  async resendInvitation({
    parameters,
    body,
  }: RouteInputs<typeof platformResendInvitationRoute>): Promise<
    RouteResult<typeof platformResendInvitationRoute>
  > {
    const id = readUserId(parameters.id);
    await this.confirmPassword(body.currentPassword);
    const sent = await this.inviteUser.resend(id);
    if (typeof sent === "string") throw new ApiError(CODE_BY_REFUSAL[sent]);
    return { id: sent.userId.toString(), isSent: sent.isSent };
  }

  @Route(platformChangeRoleRoute)
  async changeRole({
    parameters,
    body,
  }: RouteInputs<typeof platformChangeRoleRoute>): Promise<undefined> {
    const id = readUserId(parameters.id);
    await this.confirmPassword(body.currentPassword);
    this.finish(await this.manageUsers.changeRole(id, body.role));
  }

  @Route(platformDeactivateUserRoute)
  async deactivate({
    parameters,
    body,
  }: RouteInputs<typeof platformDeactivateUserRoute>): Promise<undefined> {
    const id = readUserId(parameters.id);
    await this.confirmPassword(body.currentPassword);
    this.finish(await this.manageUsers.deactivate(id));
  }

  /** Before a sensitive action, because a session can be stolen or left open. */
  private async confirmPassword(text: string): Promise<void> {
    const result = await this.checkPassword.execute(
      sessionOf(this.request).user.email,
      Password.from(text),
      NetworkAddress.from(this.request.ip ?? ""),
    );
    if (result === "too_soon") throw new ApiError("too_many_attempts");
    if (result === "failed") throw new ApiError("wrong_password");
  }

  private finish(change: PlatformUserChange): undefined {
    if (change !== "saved") throw new ApiError(CODE_BY_REFUSAL[change]);
  }
}
