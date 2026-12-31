import { vi } from "vitest";

export type ApiOutput = { stdout: string };

type Entry = Record<string, unknown>;

export const parseEntries = ({ stdout }: ApiOutput): Entry[] =>
  stdout
    .trimEnd()
    .split("\n")
    .map((line) => JSON.parse(line));

// Output can arrive after the response.
export const waitForEntries = (
  output: ApiOutput,
  wanted: Entry,
  count = 1,
): Promise<Entry[]> =>
  vi.waitFor(() => {
    const found = parseEntries(output).filter((entry) =>
      Object.entries(wanted).every(([name, value]) => entry[name] === value),
    );
    if (found.length < count) {
      throw new Error(
        `Expected ${count} entries with ${JSON.stringify(wanted)}, but got:\n${output.stdout}`,
      );
    }
    return found;
  });
