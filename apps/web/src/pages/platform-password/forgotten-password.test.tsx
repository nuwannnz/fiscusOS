import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  type Answer,
  answerInTurn,
} from "../../api/test/helpers/answer-in-turn.js";
import { routes } from "../../routes.js";
import { openPage } from "../../test/helpers/open-page.js";
import { fail, NO_CONTENT } from "../platform/test/constants/answers.js";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

const requestLink = async (...answers: Answer[]) => {
  const sent = answerInTurn(...answers);
  const { user } = openPage(routes, "/platform/sign-in");
  await user.click(
    await screen.findByRole("link", { name: "Forgotten your password?" }),
  );
  await screen.findByRole("heading", { level: 1, name: "Forgotten password" });
  await user.type(screen.getByLabelText("Email address"), "ada@example.com");
  await user.keyboard("{Enter}");
  return sent;
};

it("is reached from signing in, and does not say whether the user exists", async () => {
  const sent = await requestLink(NO_CONTENT);

  expect(
    (await screen.findByText(/If this address belongs/)).textContent,
  ).toContain("for 1 hour");
  expect(sent.mock.lastCall?.[0]).toBe("/v1/platform/password-resets");
  expect(sent.mock.lastCall?.[1]?.body).toBe('{"email":"ada@example.com"}');
});

it("shows what is wrong with the address, and keeps it", async () => {
  const { status, body } = fail("invalid_request");
  await requestLink({
    status,
    body: {
      ...(body as object),
      fields: [{ field: "body.email", message: "Use a valid address." }],
    },
  });

  expect(await screen.findByText("Use a valid address.")).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("Email address").value).toBe(
    "ada@example.com",
  );
  expect(screen.queryByText("Check your email")).toBeNull();
});
