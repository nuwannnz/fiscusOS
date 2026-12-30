export const DOCKER_NOT_RUNNING =
  "Docker is not running or not installed. Start Docker, then run pnpm test:integration again.";

export const REMOVAL_DEADLINE_MS = 30_000;

export const REMOVAL_POLL_MS = 500;

export const RUN_LABEL = "org.fiscus-os.test-run";

// Waits for its input to close, which happens however its parent exits.
export const REMOVE_ON_EXIT_SCRIPT = `
cat > /dev/null
ids=$(docker ps --all --quiet --filter "label=$1")
[ -z "$ids" ] || docker rm --force --volumes $ids
`;
