import { platformSignInRoute, type RouteInputs } from "@fiscus-os/contracts";
import { ApiError, Route } from "@fiscus-os/contracts/nest";
import { addLogContext } from "@fiscus-os/logger";
import { Controller, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import {
  EmailAddress,
  InvalidValueError,
  NetworkAddress,
  Password,
  type PlatformSignIn,
  type SignInRefusal,
  SignInPlatformUser,
} from "../application/sign-in-platform-user.js";
import {
  PLATFORM_SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./constants/session-cookie.js";
import type { PlatformRequest } from "./platform-request.js";

type Credentials = RouteInputs<typeof platformSignInRoute>["body"];

// A described method receives only its inputs, so the response comes from the
// request, which makes this controller one for each request.
@Controller()
export class PlatformSignInController {
  constructor(
    @Inject(SignInPlatformUser)
    private readonly signInPlatformUser: SignInPlatformUser,
    @Inject(REQUEST) private readonly request: PlatformRequest,
  ) {}

  @Route(platformSignInRoute)
  async signIn({ body }: { body: Credentials }): Promise<undefined> {
    const signIn = await this.check(body);
    if (signIn === "too_soon") throw new ApiError("too_many_attempts");
    if (signIn === "failed") throw new ApiError("sign_in_failed");

    addLogContext({ userId: signIn.userId.toString() });
    this.request.res.cookie(
      PLATFORM_SESSION_COOKIE,
      signIn.token.reveal(),
      SESSION_COOKIE_OPTIONS,
    );
  }

  private async check({
    email,
    password,
  }: Credentials): Promise<PlatformSignIn | SignInRefusal> {
    let address: EmailAddress;
    try {
      address = EmailAddress.from(email);
    } catch (error) {
      if (error instanceof InvalidValueError) return "failed";
      throw error;
    }
    return this.signInPlatformUser.execute(
      address,
      Password.from(password),
      NetworkAddress.from(this.request.ip ?? ""),
    );
  }
}
