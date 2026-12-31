import { Access, ApiError, Route } from "@fiscus-os/contracts/nest";
import type { RouteInputs, RouteResult } from "@fiscus-os/contracts";
import { Body, Controller, Get, Post, Put } from "@nestjs/common";
import { SAMPLE } from "../constants/sample.js";
import {
  createSample,
  ignoreInputs,
  readDraft,
  readNote,
  readSample,
  removeSample,
  updateSample,
} from "./sample-routes.js";

@Controller()
export class SampleController {
  private result: unknown = SAMPLE;
  private runs = 0;

  @Put("result")
  @Access("public")
  setResult(@Body() body: { value?: unknown }) {
    this.result = body.value;
  }

  @Get("plain")
  @Access("public")
  plain() {
    return SAMPLE;
  }

  @Get("runs")
  @Access("public")
  countRuns() {
    return { runs: this.runs };
  }

  @Get("coded-failure")
  @Access("public")
  fail(): never {
    throw new ApiError("not_found");
  }

  @Post("plain")
  @Access("public")
  createPlain() {
    return SAMPLE;
  }

  @Route(readSample)
  read() {
    return this.result as RouteResult<typeof readSample>;
  }

  @Route(createSample)
  async create() {
    return this.result as RouteResult<typeof createSample>;
  }

  @Route(readNote)
  note() {
    return this.result as RouteResult<typeof readNote>;
  }

  @Route(readDraft)
  draft() {
    return this.result as RouteResult<typeof readDraft>;
  }

  @Route(removeSample)
  remove(): undefined {}

  @Route(updateSample)
  update(inputs: RouteInputs<typeof updateSample>) {
    return inputs;
  }

  @Route(ignoreInputs)
  ignore(): undefined {
    this.runs += 1;
  }
}
