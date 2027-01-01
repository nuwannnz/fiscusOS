import { SignInPlatformUser } from "@fiscus-os/identity";
import { PlatformSignInController } from "@fiscus-os/identity/http";
import { type DatabaseCheck, ReadSystemStatus } from "@fiscus-os/system";
import { SystemController } from "@fiscus-os/system/http";
import { type DynamicModule, Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller.js";

@Module({})
class AppModule {}

export const createAppModule = ({
  databaseCheck,
  signInPlatformUser,
}: {
  databaseCheck: DatabaseCheck;
  signInPlatformUser: SignInPlatformUser;
}): DynamicModule => ({
  module: AppModule,
  controllers: [HealthController, SystemController, PlatformSignInController],
  providers: [
    {
      provide: ReadSystemStatus,
      useValue: new ReadSystemStatus(databaseCheck),
    },
    { provide: SignInPlatformUser, useValue: signInPlatformUser },
  ],
});
