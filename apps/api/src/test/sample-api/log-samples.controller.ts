import { setTimeout as delay } from "node:timers/promises";
import { Access } from "@fiscus-os/contracts/nest";
import { addLogContext, logger } from "@fiscus-os/logger";
import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import {
  LARGE_RESPONSE_LENGTH,
  ORGANISATION_ID,
  SLOW_ROUTE_MS,
  USER_ID,
} from "../constants/log-samples.js";

@Controller("log-samples")
export class LogSamplesController {
  private releaseFirst: (() => void) | undefined;

  @Post("overlapping")
  @Access("public")
  async overlap(@Body() { label }: { label: string }) {
    if (this.releaseFirst) {
      this.releaseFirst();
      this.releaseFirst = undefined;
    } else {
      await new Promise<void>((resolve) => (this.releaseFirst = resolve));
    }
    logger.info("Sample entry", { label });
  }

  @Post("links/:token")
  @Access("public")
  followLink() {}

  @Post("failures/:token")
  @Access("public")
  repeatRequest(
    @Param() parameters: unknown,
    @Query() query: unknown,
    @Headers() headers: unknown,
    @Body() body: unknown,
  ): never {
    throw new Error(JSON.stringify({ parameters, query, headers, body }));
  }

  @Get("large")
  @Access("public")
  sendLarge() {
    return "a".repeat(LARGE_RESPONSE_LENGTH);
  }

  @Get("slow")
  @Access("public")
  async failSlowly(): Promise<never> {
    await delay(SLOW_ROUTE_MS);
    throw new Error("The slow work failed.");
  }

  @Get("identified")
  @Access("public")
  identify() {
    addLogContext({ userId: USER_ID, organisationId: ORGANISATION_ID });
  }
}
