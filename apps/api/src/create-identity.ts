import {
  AcceptPlatformInvitation,
  ChangePlatformPassword,
  CheckPlatformPassword,
  FindPlatformSession,
  InvitePlatformUser,
  type ManagedPlatformUsers,
  ManagePlatformSessions,
  ManagePlatformUsers,
  type PasswordHasher,
  type PlatformEmails,
  type PlatformInvitations,
  type PlatformPasswords,
  type PlatformSessions,
  type PlatformUsers,
  RequestPasswordReset,
  ResetPlatformPassword,
  type SignInAttempts,
  SignInPlatformUser,
} from "@fiscus-os/identity";
import { PlatformAccess } from "@fiscus-os/identity/http";

export interface IdentityPorts {
  readonly users: PlatformUsers;
  readonly managedUsers: ManagedPlatformUsers;
  readonly invitations: PlatformInvitations;
  readonly sessions: PlatformSessions;
  readonly attempts: SignInAttempts;
  readonly passwords: PlatformPasswords;
  /** Requests for a password reset, counted like attempts to sign in. */
  readonly resetRequests: SignInAttempts;
  readonly hasher: PasswordHasher;
  readonly emails: PlatformEmails;
}

/** What the identity module's controllers and the access guard use. */
export const createIdentity = ({
  users,
  managedUsers,
  invitations,
  sessions,
  attempts,
  passwords,
  resetRequests,
  hasher,
  emails,
}: IdentityPorts) => {
  const checkPlatformPassword = new CheckPlatformPassword(
    users,
    hasher,
    attempts,
  );
  return {
    checkPlatformPassword,
    signInPlatformUser: new SignInPlatformUser(checkPlatformPassword, sessions),
    platformAccess: new PlatformAccess(new FindPlatformSession(sessions)),
    managePlatformSessions: new ManagePlatformSessions(sessions),
    changePlatformPassword: new ChangePlatformPassword(passwords, hasher),
    requestPasswordReset: new RequestPasswordReset(
      passwords,
      emails,
      resetRequests,
    ),
    resetPlatformPassword: new ResetPlatformPassword(passwords, hasher),
    managePlatformUsers: new ManagePlatformUsers(managedUsers),
    invitePlatformUser: new InvitePlatformUser(invitations, emails),
    acceptPlatformInvitation: new AcceptPlatformInvitation(invitations, hasher),
  };
};
