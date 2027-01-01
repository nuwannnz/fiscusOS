import { expect, it } from "vitest";
import { isCrossSite } from "./is-cross-site.js";

it.each([
  ["POST", { "sec-fetch-site": "cross-site" }, true],
  ["POST", { "sec-fetch-site": "same-site" }, true],
  ["DELETE", { "sec-fetch-site": "cross-site" }, true],
  ["POST", { "sec-fetch-site": "same-origin" }, false],
  ["POST", { "sec-fetch-site": "none" }, false],
  // Browsers without Sec-Fetch-Site.
  ["POST", { origin: "https://evil.example" }, true],
  ["POST", { origin: "https://app.example.com:8443" }, true],
  ["POST", { origin: "null" }, true],
  ["POST", { origin: "https://app.example.com" }, false],
  // Not a browser.
  ["POST", {}, false],
  ["GET", { "sec-fetch-site": "cross-site" }, false],
  ["HEAD", { origin: "https://evil.example" }, false],
])("%s with %o: %s", (method, headers, expected) => {
  const received = { host: "app.example.com", ...headers };
  expect(isCrossSite({ method, headers: received })).toBe(expected);
});
