import type { Plugin } from "vite";
import {
  DEVELOPMENT_NONCE,
  HEADER_ONLY_POLICY,
  POLICY,
  POLICY_HEADER,
} from "./constants/security-policy.js";

const writePolicy = (policy: Readonly<Record<string, readonly string[]>>) =>
  Object.entries(policy)
    .map(([name, sources]) => [name, ...sources].join(" "))
    .join("; ");

const developmentPolicy = () => {
  const allow = (name: string) => [
    ...(POLICY[name] ?? []),
    `'nonce-${DEVELOPMENT_NONCE}'`,
  ];
  return {
    ...POLICY,
    "script-src": allow("script-src"),
    "style-src": allow("style-src"),
    ...HEADER_ONLY_POLICY,
  };
};

/** Puts the policy in the built page, and in the headers of Vite's servers. */
export const securityPolicy = (): Plugin => ({
  name: "fiscus-os:security-policy",
  config: (_config, { command, isPreview }) => ({
    ...(command === "serve" &&
      !isPreview && { html: { cspNonce: DEVELOPMENT_NONCE } }),
    server: { headers: { [POLICY_HEADER]: writePolicy(developmentPolicy()) } },
    preview: {
      headers: {
        [POLICY_HEADER]: writePolicy({ ...POLICY, ...HEADER_ONLY_POLICY }),
      },
    },
  }),
  transformIndexHtml: (_html, { server }) =>
    server
      ? []
      : [
          {
            tag: "meta",
            attrs: {
              "http-equiv": POLICY_HEADER,
              content: writePolicy(POLICY),
            },
            injectTo: "head-prepend",
          },
        ],
});
