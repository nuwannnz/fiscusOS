export const DOCKER_NOT_RUNNING =
  "Docker is not running or not installed. Start Docker, then run pnpm test:integration again.";

// Ryuk waits for other runs sharing it, so removal can be slow.
export const REMOVAL_DEADLINE_MS = 120_000;

export const REMOVAL_POLL_MS = 500;
