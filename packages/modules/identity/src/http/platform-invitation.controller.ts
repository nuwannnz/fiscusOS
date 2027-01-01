import {
  platformAcceptInvitationRoute,
  type RouteInputs,
} from "@fiscus-os/contracts";
import { ApiError, Route } from "@fiscus-os/contracts/nest";
import { addLogContext } from "@fiscus-os/logger";
import { Controller, Inject } from "@nestjs/common";
import {
  AcceptPlatformInvitation,
  NewPassword,
  OneTimeSecret,
} from "../application/accept-platform-invitation.js";
import { InvalidValueError } from "../application/find-platform-session.js";
import { readFields } from "./helpers/read-fields.js";

const readSecret = (text: string): OneTimeSecret => {
  try {
    return OneTimeSecret.from(text);
  } catch (error) {
    // Part of the link is missing, and only a new one helps.
    if (error instanceof InvalidValueError)
      throw new ApiError("link_not_valid");
    throw error;
  }
};

@Controller()
export class PlatformInvitationController {
  constructor(
    @Inject(AcceptPlatformInvitation)
    private readonly acceptInvitation: AcceptPlatformInvitation,
  ) {}

  @Route(platformAcceptInvitationRoute)
  async accept({
    body,
  }: RouteInputs<typeof platformAcceptInvitationRoute>): Promise<undefined> {
    const secret = readSecret(body.secret);
    const { password } = readFields({
      password: () => NewPassword.from(body.password),
    });
    const userId = await this.acceptInvitation.execute(secret, password);
    if (!userId) throw new ApiError("link_not_valid");
    addLogContext({ userId: userId.toString() });
  }
}
