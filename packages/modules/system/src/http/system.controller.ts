import { statusRoute } from "@fiscus-os/contracts";
import { Route } from "@fiscus-os/contracts/nest";
import { Controller, Inject } from "@nestjs/common";
import { ReadSystemStatus } from "../application/read-system-status.js";

@Controller()
export class SystemController {
  constructor(
    @Inject(ReadSystemStatus)
    private readonly readSystemStatus: ReadSystemStatus,
  ) {}

  @Route(statusRoute)
  readStatus() {
    return this.readSystemStatus.execute();
  }
}
