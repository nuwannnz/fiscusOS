import { type DatabaseCheck, ReadSystemStatus } from "@fiscus-os/system";
import { SystemController } from "@fiscus-os/system/http";
import { type DynamicModule, Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller.js";

@Module({})
class AppModule {}

export const createAppModule = ({
  databaseCheck,
}: {
  databaseCheck: DatabaseCheck;
}): DynamicModule => ({
  module: AppModule,
  controllers: [HealthController, SystemController],
  providers: [
    {
      provide: ReadSystemStatus,
      useValue: new ReadSystemStatus(databaseCheck),
    },
  ],
});
