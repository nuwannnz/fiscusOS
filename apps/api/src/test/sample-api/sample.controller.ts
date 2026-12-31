import { ApiError, Route } from "@fiscus-os/contracts/nest";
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
  setResult(@Body() body: { value?: unknown }) {
    this.result = body.value;
  }

  @Get("plain")
  plain() {
    return SAMPLE;
  }

  @Get("runs")
  countRuns() {
    return { runs: this.runs };
  }

  @Get("coded-failure")
  fail(): never {
    throw new ApiError("not_found");
  }

  @Post("plain")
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
