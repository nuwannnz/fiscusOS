import "reflect-metadata";
import { createApp } from "../../create-app.js";
import { SampleModule } from "./sample.module.js";

const app = await createApp(SampleModule);
await app.listen(Number(process.env.PORT));
