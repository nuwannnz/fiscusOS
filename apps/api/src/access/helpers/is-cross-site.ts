import type { IncomingHttpHeaders } from "node:http";
import { SAFE_METHODS, TRUSTED_FETCH_SITES } from "../constants/cross-site.js";

export interface CheckedRequest {
  readonly method: string;
  readonly headers: IncomingHttpHeaders;
}

/**
 * Whether a browser sent this for another site. Scripts on a page cannot
 * change these headers. A request with neither is not from a browser.
 */
export const isCrossSite = ({ method, headers }: CheckedRequest): boolean => {
  if (SAFE_METHODS.has(method)) return false;
  const fetchSite = headers["sec-fetch-site"];
  if (fetchSite !== undefined) {
    return !TRUSTED_FETCH_SITES.has(String(fetchSite));
  }
  const { origin, host } = headers;
  if (origin === undefined) return false;
  return !URL.canParse(origin) || new URL(origin).host !== host;
};
