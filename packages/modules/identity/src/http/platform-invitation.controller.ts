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
} from "../application/accept-platform-invitation.js";
import { readFields } from "./helpers/read-fields.js";
import { readSecret } from "./helpers/read-secret.js";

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
