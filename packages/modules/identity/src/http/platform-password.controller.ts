import {
  platformChangePasswordRoute,
  platformRequestPasswordResetRoute,
  platformResetPasswordRoute,
  type RouteInputs,
} from "@fiscus-os/contracts";
import { ApiError, Route } from "@fiscus-os/contracts/nest";
import { addLogContext, logger } from "@fiscus-os/logger";
import { Controller, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import { ChangePlatformPassword } from "../application/change-platform-password.js";
import { CheckPlatformPassword } from "../application/check-platform-password.js";
import {
  EmailAddress,
  NetworkAddress,
  RequestPasswordReset,
} from "../application/request-password-reset.js";
import {
  NewPassword,
  ResetPlatformPassword,
} from "../application/reset-platform-password.js";
import { confirmPassword } from "./helpers/confirm-password.js";
import { readFields } from "./helpers/read-fields.js";
import { readSecret } from "./helpers/read-secret.js";
import { sessionOf } from "./helpers/session-of.js";
import type { PlatformRequest } from "./platform-request.js";

@Controller()
export class PlatformPasswordController {
  constructor(
    @Inject(CheckPlatformPassword)
    private readonly checkPassword: CheckPlatformPassword,
    @Inject(ChangePlatformPassword)
    private readonly changePassword: ChangePlatformPassword,
    @Inject(RequestPasswordReset)
    private readonly requestReset: RequestPasswordReset,
    @Inject(ResetPlatformPassword)
    private readonly resetPassword: ResetPlatformPassword,
    @Inject(REQUEST) private readonly request: PlatformRequest,
  ) {}

  @Route(platformChangePasswordRoute)
  async change({
    body,
  }: RouteInputs<typeof platformChangePasswordRoute>): Promise<undefined> {
    const { newPassword } = readFields({
      newPassword: () => NewPassword.from(body.newPassword),
    });
    const checked = await confirmPassword(
      this.checkPassword,
      this.request,
      body.currentPassword,
    );
    const isChanged = await this.changePassword.execute(
      checked,
      newPassword,
      sessionOf(this.request).id,
    );
    // It was replaced in the meantime, so what was typed is no longer right.
    if (!isChanged) throw new ApiError("wrong_password");
  }

  @Route(platformRequestPasswordResetRoute)
  async requestLink({
    body,
  }: RouteInputs<
    typeof platformRequestPasswordResetRoute
  >): Promise<undefined> {
    const { email } = readFields({
      email: () => EmailAddress.from(body.email),
    });
    const address = NetworkAddress.from(this.request.ip ?? "");
    if (!(await this.requestReset.isAllowed(email, address))) {
      throw new ApiError("too_many_attempts");
    }
    // Not awaited, because the time it takes would tell whether the user exists.
    void this.requestReset.send(email).catch((error: unknown) => {
      logger.error("Password reset link was not created", { error });
    });
  }

  @Route(platformResetPasswordRoute)
  async reset({
    body,
  }: RouteInputs<typeof platformResetPasswordRoute>): Promise<undefined> {
    const secret = readSecret(body.secret);
    const { password } = readFields({
      password: () => NewPassword.from(body.password),
    });
    const userId = await this.resetPassword.execute(secret, password);
    if (!userId) throw new ApiError("link_not_valid");
    addLogContext({ userId: userId.toString() });
  }
}
