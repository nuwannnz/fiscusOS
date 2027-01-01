import { Access } from "@fiscus-os/contracts/nest";
import { Controller, Get, Module } from "@nestjs/common";
import { createTestAppModule } from "../helpers/create-test-app-module.js";
import { run } from "./access-samples.module.js";

const forcedOntoClass = Access("public") as unknown as ClassDecorator;

const failingAccess = {
  get permission(): "samples.read" {
    throw new Error("The access could not be read.");
  },
};

@Controller("mistaken")
class MistakenController {
  @Get("unknown")
  @Access("everyone" as "public")
  unknown() {
    run();
  }

  @Get("empty")
  @Access({ permission: "" as "samples.read" })
  empty() {
    run();
  }

  @Get("failing")
  @Access(failingAccess)
  failing() {
    run();
  }
}

@Controller("class")
@forcedOntoClass
class PublicClassController {
  @Get()
  read() {
    run();
  }
}

@forcedOntoClass
class PublicParent {}

@Controller("child")
class ChildController extends PublicParent {
  @Get()
  read() {
    run();
  }
}

class SharedMethods {
  @Get("inherited")
  @Access("public")
  inherited() {
    run();
  }

  @Get("replaced")
  @Access("public")
  replaced() {
    run();
  }
}

@Controller("shared")
class SharedController extends SharedMethods {
  @Get("replaced")
  override replaced() {
    run();
  }
}

@Module({
  imports: [createTestAppModule()],
  controllers: [
    MistakenController,
    PublicClassController,
    ChildController,
    SharedController,
  ],
})
export class MistakenDeclarationsModule {}
