import type { ServerResponse } from "node:http";
import { Controller, Get, HttpException, Res } from "@nestjs/common";
import { SECRET } from "../constants/secret.js";

@Controller("failures")
export class FailuresController {
  @Get("secret")
  secret(): never {
    throw new Error(SECRET);
  }

  @Get("database")
  database(): never {
    throw Object.assign(new Error(`duplicate key: ${SECRET}`), {
      code: "23505",
      detail: `Key (email)=(${SECRET}) already exists.`,
      query: `INSERT INTO users VALUES ('${SECRET}')`,
    });
  }

  @Get("text")
  text(): never {
    throw SECRET;
  }

  @Get("lookalike")
  lookalike(): never {
    throw Object.assign(new Error(SECRET), {
      status: 404,
      statusCode: 404,
      expose: true,
    });
  }

  @Get("teapot")
  teapot(): never {
    throw new HttpException(SECRET, 418);
  }

  @Get("started")
  async started(@Res() response: ServerResponse) {
    await new Promise((resolve) => response.write("started", resolve));
    throw new Error(SECRET);
  }
}
