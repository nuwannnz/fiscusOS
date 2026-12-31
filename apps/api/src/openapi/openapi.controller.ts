import { openApiRoute, type RouteResult } from "@fiscus-os/contracts";
import { Route } from "@fiscus-os/contracts/nest";
import { Controller } from "@nestjs/common";

@Controller()
export class OpenApiController {
  document: RouteResult<typeof openApiRoute> = {};

  @Route(openApiRoute)
  read() {
    return this.document;
  }
}
