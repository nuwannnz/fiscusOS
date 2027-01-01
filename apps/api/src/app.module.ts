import { EndPlatformSession, SignInPlatformUser } from "@fiscus-os/identity";
import {
  PlatformAccess,
  PlatformSessionController,
  PlatformSignInController,
} from "@fiscus-os/identity/http";
import { type DatabaseCheck, ReadSystemStatus } from "@fiscus-os/system";
import { SystemController } from "@fiscus-os/system/http";
import { type DynamicModule, Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller.js";

@Module({})
class AppModule {}

export const createAppModule = ({
  databaseCheck,
  signInPlatformUser,
  platformAccess,
  endPlatformSession,
}: {
  databaseCheck: DatabaseCheck;
  signInPlatformUser: SignInPlatformUser;
  platformAccess: PlatformAccess;
  endPlatformSession: EndPlatformSession;
}): DynamicModule => ({
  module: AppModule,
  controllers: [
    HealthController,
    SystemController,
    PlatformSignInController,
    PlatformSessionController,
  ],
  providers: [
    {
      provide: ReadSystemStatus,
      useValue: new ReadSystemStatus(databaseCheck),
    },
    { provide: SignInPlatformUser, useValue: signInPlatformUser },
    { provide: PlatformAccess, useValue: platformAccess },
    { provide: EndPlatformSession, useValue: endPlatformSession },
  ],
});
