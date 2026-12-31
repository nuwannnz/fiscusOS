import type { ErrorCode } from "@fiscus-os/contracts";

export const CODE_BY_STATUS: ReadonlyMap<number, ErrorCode> = new Map([
  [404, "not_found"],
  [413, "request_too_large"],
]);
