import { createInterface } from "node:readline";
import { Writable } from "node:stream";

type Input = NodeJS.ReadableStream & { isTTY?: boolean };

/** Asks twice at a terminal, without showing what is typed. Otherwise reads one line. */
export const readPassword = async (
  input: Input,
  prompts: NodeJS.WritableStream,
): Promise<string> => {
  const isTerminal = input.isTTY === true;
  const lines = createInterface({
    input,
    // The terminal echoes through this stream, so nothing typed is shown.
    output: new Writable({ write: (_chunk, _encoding, done) => done() }),
    terminal: isTerminal,
    historySize: 0,
  });
  const answers = lines[Symbol.asyncIterator]();
  const ask = async (prompt: string): Promise<string> => {
    if (isTerminal) prompts.write(prompt);
    const { value, done } = await answers.next();
    if (isTerminal) prompts.write("\n");
    if (done) throw new Error("No password was given.");
    return value;
  };

  try {
    const password = await ask("Password: ");
    if (isTerminal && (await ask("Repeat the password: ")) !== password) {
      throw new Error("The passwords do not match.");
    }
    return password;
  } finally {
    lines.close();
  }
};
