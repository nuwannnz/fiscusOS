import { Access } from "@fiscus-os/contracts/nest";
import { logger } from "@fiscus-os/logger";
import { Body, Controller, Post } from "@nestjs/common";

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
}
