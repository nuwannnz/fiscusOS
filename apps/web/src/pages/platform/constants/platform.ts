export const PLATFORM_HOME = "/platform";
export const PLATFORM_USERS = "/platform/users";
export const PLATFORM_ACCOUNT = "/platform/account";
export const PLATFORM_FORGOTTEN_PASSWORD = "/platform/forgotten-password";
export const PLATFORM_SIGN_IN = "/platform/sign-in";
export const PLATFORM_SIGN_OUT = "/platform/sign-out";

/** Names the route whose loader gives the signed-in platform user. */
export const PLATFORM_ROUTE_ID = "platform";

export const ROLE_NAMES = {
  "platform-admin": "Platform admin",
  "platform-staff": "Platform staff",
} as const;
