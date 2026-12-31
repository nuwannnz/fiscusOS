import { Module } from "@nestjs/common";
import { FailuresController } from "./failures.controller.js";
import { SampleController } from "./sample.controller.js";

@Module({ controllers: [SampleController, FailuresController] })
export class SampleModule {}
