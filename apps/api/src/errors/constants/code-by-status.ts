import type { ErrorCode } from "@fiscus-os/contracts";

export const CODE_BY_STATUS: ReadonlyMap<number, ErrorCode> = new Map([
  [401, "not_signed_in"],
  [403, "forbidden"],
  [404, "not_found"],
  [413, "request_too_large"],
]);
