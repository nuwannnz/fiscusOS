export const UPGRADE_TIMEOUT_MS = 120_000;

export const RELEASE_TAG_PATTERN = /^v\d+\.\d+\.\d+$/;

export const MIGRATIONS_PATH = "packages/db/migrations";

// Keeps the machine's Git settings out of the temporary repositories.
export const ISOLATED_GIT_SETTINGS = {
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};
