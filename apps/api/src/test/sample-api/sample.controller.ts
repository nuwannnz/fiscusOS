import { Route } from "@fiscus-os/contracts/nest";
import { Controller, Get, Post } from "@nestjs/common";
import { SAMPLE } from "../constants/sample.js";
import { createSample, readSample, removeSample } from "./sample-routes.js";

@Controller()
export class SampleController {
  @Get("plain")
  plain() {
    return SAMPLE;
  }

  @Post("plain")
  createPlain() {
    return SAMPLE;
  }

  @Route(readSample)
  read() {
    return SAMPLE;
  }

  @Route(createSample)
  create() {
    return SAMPLE;
  }

  @Route(removeSample)
  remove(): undefined {}
}
