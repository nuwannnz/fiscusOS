import { onTestFinished, vi } from "vitest";

export interface Answer {
  readonly status: number;
  readonly body?: unknown;
}

/** Replaces `fetch` for one test. Each call gets the next answer, and then fails. */
export const answerInTurn = (...answers: Answer[]) => {
  const fake = vi.fn<typeof fetch>(async () => {
    const answer = answers.shift();
    if (!answer) throw new TypeError("Failed to fetch");
    const { status, body } = answer;
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
    });
  });
  vi.stubGlobal("fetch", fake);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return fake;
};
