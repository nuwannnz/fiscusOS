import { Module } from "@nestjs/common";
import { FailuresController } from "./failures.controller.js";
import { LogSamplesController } from "./log-samples.controller.js";
import { SampleController } from "./sample.controller.js";

@Module({
  controllers: [SampleController, FailuresController, LogSamplesController],
})
export class SampleModule {}
