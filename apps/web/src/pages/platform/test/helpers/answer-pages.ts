import {
  type Answer,
  answerInTurn,
} from "../../../../api/test/helpers/answer-in-turn.js";
import { SIGNED_IN } from "../constants/answers.js";

/**
 * Answers each page's loaders by address, because they load together, and then
 * changes in turn. Any other address says who is signed in.
 */
export const answerPages = (
  pages: Readonly<Record<string, Answer>>,
  ...changes: Answer[]
) => {
  const fake = answerInTurn();
  fake.mockImplementation(async (address, init) => {
    const answer =
      init?.method === "GET"
        ? (pages[String(address)] ?? SIGNED_IN)
        : changes.shift();
    if (!answer) throw new TypeError("Failed to fetch");
    return new Response(answer.body ? JSON.stringify(answer.body) : null, {
      status: answer.status,
    });
  });
  const readChanges = () =>
    fake.mock.calls
      .filter(([, init]) => init?.method !== "GET")
      .map(([address, init]) => [
        `${init?.method} ${address}`,
        init?.body && JSON.parse(String(init.body)),
      ]);
  return { fake, readChanges };
};
