import { platformSignInRoute, type RouteInputs } from "@fiscus-os/contracts";
import { ApiError, Route } from "@fiscus-os/contracts/nest";
import { addLogContext } from "@fiscus-os/logger";
import { Controller, Inject } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import {
  EmailAddress,
  InvalidValueError,
  Password,
  type PlatformSignIn,
  SignInPlatformUser,
} from "../application/sign-in-platform-user.js";
import {
  PLATFORM_SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from "./constants/session-cookie.js";

type Credentials = RouteInputs<typeof platformSignInRoute>["body"];

interface RequestWithResponse {
  readonly res: {
    cookie(
      name: string,
      value: string,
      options: typeof SESSION_COOKIE_OPTIONS,
    ): void;
  };
}

// A described method receives only its inputs, so the response comes from the
// request, which makes this controller one for each request.
@Controller()
export class PlatformSignInController {
  constructor(
    @Inject(SignInPlatformUser)
    private readonly signInPlatformUser: SignInPlatformUser,
    @Inject(REQUEST) private readonly request: RequestWithResponse,
  ) {}

  @Route(platformSignInRoute)
  async signIn({ body }: { body: Credentials }): Promise<undefined> {
    const signIn = await this.check(body);
    if (!signIn) throw new ApiError("sign_in_failed");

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
  }: Credentials): Promise<PlatformSignIn | undefined> {
    let address: EmailAddress;
    try {
      address = EmailAddress.from(email);
    } catch (error) {
      if (error instanceof InvalidValueError) return undefined;
      throw error;
    }
    return this.signInPlatformUser.execute(address, Password.from(password));
  }
}
