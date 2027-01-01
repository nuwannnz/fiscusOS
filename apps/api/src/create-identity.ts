import {
  AcceptPlatformInvitation,
  CheckPlatformPassword,
  EndPlatformSession,
  FindPlatformSession,
  InvitePlatformUser,
  type ManagedPlatformUsers,
  ManagePlatformUsers,
  type PasswordHasher,
  type PlatformEmails,
  type PlatformInvitations,
  type PlatformSessions,
  type PlatformUsers,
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
    endPlatformSession: new EndPlatformSession(sessions),
    managePlatformUsers: new ManagePlatformUsers(managedUsers),
    invitePlatformUser: new InvitePlatformUser(invitations, emails),
    acceptPlatformInvitation: new AcceptPlatformInvitation(invitations, hasher),
  };
};
