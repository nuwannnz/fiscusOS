import type { ServerResponse } from "node:http";
import { Access } from "@fiscus-os/contracts/nest";
import {
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { SECRET } from "../constants/secret.js";

@Controller("failures")
export class FailuresController {
  @Get("secret")
  @Access("public")
  secret(): never {
    throw new Error(SECRET);
  }

  @Get("database")
  @Access("public")
  database(): never {
    throw Object.assign(new Error(`duplicate key: ${SECRET}`), {
      code: "23505",
      detail: `Key (email)=(${SECRET}) already exists.`,
      query: `INSERT INTO users VALUES ('${SECRET}')`,
    });
  }

  @Get("text")
  @Access("public")
  text(): never {
    throw SECRET;
  }

  @Get("lookalike")
  @Access("public")
  lookalike(): never {
    throw Object.assign(new Error(SECRET), {
      status: 404,
      statusCode: 404,
      expose: true,
    });
  }

  @Get("teapot")
  @Access("public")
  teapot(): never {
    throw new HttpException(SECRET, 418);
  }

  @Get("unauthorised")
  @Access("public")
  unauthorised(): never {
    throw new UnauthorizedException(SECRET);
  }

  @Get("forbidden")
  @Access("public")
  forbidden(): never {
    throw new ForbiddenException(SECRET);
  }

  @Get("started")
  @Access("public")
  async started(@Res() response: ServerResponse) {
    await new Promise((resolve) => response.write("started", resolve));
    throw new Error(SECRET);
  }
}
