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

const choose = async (
  [password, repeated]: [string, string],
  ...answers: Answer[]
) => {
  const sent = answerInTurn(...answers);
  const { user } = openPage(routes, "/platform/invitation#the-secret");
  await user.type(await screen.findByLabelText("Password"), password);
  await user.type(screen.getByLabelText("Repeat the password"), repeated);
  await user.keyboard("{Enter}");
  return sent;
};

it("sends the link's secret with the password, and leads to signing in", async () => {
  const password = "correct horse battery";
  const sent = await choose([password, password], NO_CONTENT);

  expect(await screen.findByText("Your password is set")).toBeTruthy();
  expect(
    screen.getByRole("heading", { level: 1, name: "Platform sign-in" }),
  ).toBeTruthy();
  expect(sent.mock.lastCall?.[0]).toBe("/v1/platform/invitations/accept");
  expect(JSON.parse(String(sent.mock.lastCall?.[1]?.body))).toEqual({
    secret: "the-secret",
    password,
  });
});

it("sends nothing when the passwords differ", async () => {
  const sent = await choose(["one password", "another password"]);

  expect(
    await screen.findByText("The passwords are not the same."),
  ).toBeTruthy();
  expect(sent).not.toHaveBeenCalled();
});

it("says when the link no longer works", async () => {
  await choose(["a password", "a password"], fail("link_not_valid"));

  expect((await screen.findByRole("alert")).textContent).toContain(
    "Ask for a new one.",
  );
});

it("says when the link is not complete", async () => {
  openPage(routes, "/platform/invitation");

  expect(await screen.findByText("This link is not complete")).toBeTruthy();
  expect(screen.queryByLabelText("Password")).toBeNull();
});
