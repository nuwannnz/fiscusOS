import { onTestFinished, vi } from "vitest";

/** Replaces `fetch` for one test. Text is sent as it is, and the rest as JSON. */
export const answerWith = (
  body: unknown,
  { status = 200, headers = {} }: ResponseInit = {},
) => {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  const fake = vi.fn<typeof fetch>(
    async () => new Response(status === 204 ? null : text, { status, headers }),
  );
  vi.stubGlobal("fetch", fake);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return fake;
};
