import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { readPostgresImage } from "./read-postgres-image.js";
import { removeContainersOnExit } from "./remove-containers-on-exit.js";

export const startDatabase = async () => {
  const image = await readPostgresImage();
  const container = await new PostgreSqlContainer(image)
    .withLabels(removeContainersOnExit())
    .start();
  return {
    connectionUri: container.getConnectionUri(),
    stop: async (): Promise<void> => {
      await container.stop();
    },
  };
};
