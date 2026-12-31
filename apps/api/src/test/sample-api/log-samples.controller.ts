import { Access } from "@fiscus-os/contracts/nest";
import { addLogContext, logger } from "@fiscus-os/logger";
import { Body, Controller, Get, Post } from "@nestjs/common";
import { ORGANISATION_ID, USER_ID } from "../constants/log-samples.js";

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

  @Get("identified")
  @Access("public")
  identify() {
    addLogContext({ userId: USER_ID, organisationId: ORGANISATION_ID });
  }
}
