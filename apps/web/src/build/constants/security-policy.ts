/** Only for the development server, whose tools add inline scripts and styles. */
export const DEVELOPMENT_NONCE = "fiscus-development";

export const POLICY: Readonly<Record<string, readonly string[]>> = {
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "style-src": ["'self'"],
  "font-src": ["'self'"],
  "img-src": ["'self'"],
  "connect-src": ["'self'"],
  "base-uri": ["'none'"],
  "form-action": ["'self'"],
};

/** Browsers accept this only in a header, never in the page. */
export const HEADER_ONLY_POLICY = { "frame-ancestors": ["'none'"] } as const;

export const POLICY_HEADER = "Content-Security-Policy";
