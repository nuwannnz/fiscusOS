import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { readPostgresImage } from "./read-postgres-image.js";

export const startDatabase = async () => {
  const image = await readPostgresImage();
  const container = await new PostgreSqlContainer(image).start();
  return {
    connectionUri: container.getConnectionUri(),
    stop: async (): Promise<void> => {
      await container.stop();
    },
  };
};
