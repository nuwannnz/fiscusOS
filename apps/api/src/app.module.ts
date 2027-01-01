import {
  AcceptPlatformInvitation,
  ChangePlatformPassword,
  CheckPlatformPassword,
  InvitePlatformUser,
  ManagePlatformSessions,
  ManagePlatformUsers,
  RequestPasswordReset,
  ResetPlatformPassword,
  SignInPlatformUser,
} from "@fiscus-os/identity";
import {
  PlatformAccess,
  PlatformInvitationController,
  PlatformPasswordController,
  PlatformSessionController,
  PlatformSignInController,
  PlatformUsersController,
} from "@fiscus-os/identity/http";
import { type DatabaseCheck, ReadSystemStatus } from "@fiscus-os/system";
import { SystemController } from "@fiscus-os/system/http";
import { type DynamicModule, Module } from "@nestjs/common";
import type { createIdentity } from "./create-identity.js";
import { HealthController } from "./health/health.controller.js";

@Module({})
class AppModule {}

export const createAppModule = ({
  databaseCheck,
  identity,
}: {
  databaseCheck: DatabaseCheck;
  identity: ReturnType<typeof createIdentity>;
}): DynamicModule => ({
  module: AppModule,
  controllers: [
    HealthController,
    SystemController,
    PlatformSignInController,
    PlatformSessionController,
    PlatformPasswordController,
    PlatformUsersController,
    PlatformInvitationController,
  ],
  providers: [
    {
      provide: ReadSystemStatus,
      useValue: new ReadSystemStatus(databaseCheck),
    },
    { provide: SignInPlatformUser, useValue: identity.signInPlatformUser },
    { provide: PlatformAccess, useValue: identity.platformAccess },
    {
      provide: ManagePlatformSessions,
      useValue: identity.managePlatformSessions,
    },
    {
      provide: ChangePlatformPassword,
      useValue: identity.changePlatformPassword,
    },
    { provide: RequestPasswordReset, useValue: identity.requestPasswordReset },
    {
      provide: ResetPlatformPassword,
      useValue: identity.resetPlatformPassword,
    },
    {
      provide: CheckPlatformPassword,
      useValue: identity.checkPlatformPassword,
    },
    { provide: ManagePlatformUsers, useValue: identity.managePlatformUsers },
    { provide: InvitePlatformUser, useValue: identity.invitePlatformUser },
    {
      provide: AcceptPlatformInvitation,
      useValue: identity.acceptPlatformInvitation,
    },
  ],
});
