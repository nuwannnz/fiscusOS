import { Route } from "@fiscus-os/contracts/nest";
import type { RouteResult } from "@fiscus-os/contracts";
import { Body, Controller, Get, Post, Put } from "@nestjs/common";
import { SAMPLE } from "../constants/sample.js";
import {
  createSample,
  readDraft,
  readNote,
  readSample,
  removeSample,
} from "./sample-routes.js";

@Controller()
export class SampleController {
  private result: unknown = SAMPLE;

  @Put("result")
  setResult(@Body() body: { value?: unknown }) {
    this.result = body.value;
  }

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
}
