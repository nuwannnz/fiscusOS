import { Access } from "@fiscus-os/contracts/nest";
import { Controller, Get } from "@nestjs/common";

@Controller("health")
export class HealthController {
  @Get()
  @Access("public")
  check() {
    return { status: "ok" };
  }
}
