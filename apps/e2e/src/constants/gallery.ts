const HOST = "127.0.0.1";
const PORT = "5174";

export const GALLERY_ADDRESS = `http://${HOST}:${PORT}`;
export const GALLERY_COMMAND = `pnpm --filter @fiscus-os/ui gallery --host ${HOST} --port ${PORT} --strictPort`;

export const THEMES = ["light", "dark"] as const;

/**
 * What opens over the page, and the button that opens it. The account search is
 * left out: React Aria hides the page behind it, which axe reports.
 */
export const OVERLAYS = [
  { button: /^Reverse entry$/, opens: "dialog" },
  { button: /^More actions$/, opens: "menu" },
  { button: /Payment terms$/, opens: "listbox" },
  { button: /Payment date/, opens: "dialog" },
] as const;
