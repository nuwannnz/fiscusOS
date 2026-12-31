export const ROOT = new URL("../../../", import.meta.url);
export const PROJECT = `fiscus-os-dev-test-${process.pid}`;
export const CONFLICT_PROJECT = `${PROJECT}-conflict`;
export const HEALTHY_MESSAGE = "All services are healthy";
export const DEADLINE_MILLISECONDS = 5 * 60 * 1000;
export const HOST_MARKER = new URL("node_modules/.host-only-marker", ROOT);
export const API_STARTED_MESSAGE = "Nest application successfully started";
export const RELOAD_DEADLINE_MILLISECONDS = 60 * 1000;
export const RELOAD_POLL_MILLISECONDS = 500;
// Saves at different points of a rebuild of packages/db.
export const SAVE_DELAYS_MILLISECONDS = [200, 600, 800, 1100, 1500];
