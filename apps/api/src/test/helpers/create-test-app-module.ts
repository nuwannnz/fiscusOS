import { createAppModule } from "../../app.module.js";

/** The real API's module, with a database that always answers. */
export const createTestAppModule = () =>
  createAppModule({ databaseCheck: { check: async () => "available" } });
