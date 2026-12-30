export const ROOT = new URL("../../../", import.meta.url);
export const PROJECT = `fiscus-os-dev-test-${process.pid}`;
export const CONFLICT_PROJECT = `${PROJECT}-conflict`;
export const HEALTHY_MESSAGE = "All services are healthy";
export const DEADLINE_MILLISECONDS = 5 * 60 * 1000;
export const HOST_MARKER = new URL("node_modules/.host-only-marker", ROOT);
