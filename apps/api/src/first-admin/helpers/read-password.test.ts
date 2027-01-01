import { PassThrough } from "node:stream";
import { setImmediate } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import { readPassword } from "./read-password.js";

const read = async (text: string, { isTTY }: { isTTY: boolean }) => {
  const input = Object.assign(new PassThrough(), { isTTY });
  const prompts = new PassThrough();
  let shown = "";
  prompts.on("data", (chunk) => (shown += chunk));
  input.end(text);
  const [result] = await Promise.allSettled([readPassword(input, prompts)]);
  await setImmediate();
  return { result, shown };
};

describe("readPassword", () => {
  it("asks twice at a terminal, and shows only the prompts", async () => {
    const { result, shown } = await read("a secret\ra secret\r", {
      isTTY: true,
    });

    expect(result).toEqual({ status: "fulfilled", value: "a secret" });
    expect(shown).toBe("Password: \nRepeat the password: \n");
  });

  it.each([
    ["two different passwords", "a secret\ranother\r", "do not match"],
    ["Ctrl+C", "a sec\u0003", "No password was given."],
  ])("refuses %s at a terminal", async (_case, text, reason) => {
    const { result, shown } = await read(text, { isTTY: true });

    expect(result).toMatchObject({
      status: "rejected",
      reason: { message: expect.stringContaining(reason) },
    });
    expect(shown).not.toContain("a sec");
  });

  it.each(["a secret\n", "a secret\r\n", "a secret", "a secret\nmore\n"])(
    "reads the first line of other input without a prompt: %j",
    async (text) => {
      const { result, shown } = await read(text, { isTTY: false });

      expect(result).toEqual({ status: "fulfilled", value: "a secret" });
      expect(shown).toBe("");
    },
  );

  it("refuses empty input", async () => {
    const { result } = await read("", { isTTY: false });

    expect(result).toMatchObject({
      reason: { message: "No password was given." },
    });
  });
});
