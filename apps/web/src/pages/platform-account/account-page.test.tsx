import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Answer } from "../../api/test/helpers/answer-in-turn.js";
import { routes } from "../../routes.js";
import { openPage } from "../../test/helpers/open-page.js";
import { fail, NO_CONTENT } from "../platform/test/constants/answers.js";
import { answerPages } from "../platform/test/helpers/answer-pages.js";
import { formatTime } from "./helpers/format-time.js";
import type { OwnSession } from "./load-sessions.js";
import { CURRENT, OTHER } from "./test/constants/sessions.js";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

const openAccount = async (...changes: Answer[]) => {
  const sessions: OwnSession[] = [CURRENT, OTHER];
  const api = answerPages(
    { "/v1/platform/sessions": { status: 200, body: { sessions } } },
    ...changes,
  );
  const page = openPage(routes, "/platform");
  await page.user.click(await screen.findByRole("button", { name: "Account" }));
  await page.user.click(
    await screen.findByRole("menuitem", { name: "Your account" }),
  );
  await screen.findByRole("heading", { level: 1, name: "Your account" });
  return { ...api, ...page, sessions };
};

const readField = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label).value;

describe("changing the password", () => {
  const fillIn = async (
    { user }: Awaited<ReturnType<typeof openAccount>>,
    repeated = "a brand new password",
  ) => {
    await user.type(screen.getByLabelText("Current password"), "the old one");
    await user.type(
      screen.getByLabelText("New password"),
      "a brand new password",
    );
    await user.type(screen.getByLabelText("Repeat the password"), repeated);
    await user.keyboard("{Enter}");
  };

  it("sends both passwords, says what happened and empties the form", async () => {
    const page = await openAccount(NO_CONTENT);

    await fillIn(page);

    expect(await screen.findByText("Your password was changed")).toBeTruthy();
    expect(page.readChanges()).toEqual([
      [
        "PUT /v1/platform/password",
        {
          currentPassword: "the old one",
          newPassword: "a brand new password",
        },
      ],
    ]);
    for (const label of [
      "Current password",
      "New password",
      "Repeat the password",
    ]) {
      expect(readField(label)).toBe("");
    }
  });

  it("keeps what was typed when the current password is wrong", async () => {
    const page = await openAccount(fail("wrong_password"));

    await fillIn(page);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Your password was not changed",
    );
    expect(readField("New password")).toBe("a brand new password");
  });

  it("shows why a new password is refused beside its field", async () => {
    const { status, body } = fail("invalid_request");
    const page = await openAccount({
      status,
      body: {
        ...(body as object),
        fields: [{ field: "body.newPassword", message: "Use a longer one." }],
      },
    });

    await fillIn(page);

    expect(await screen.findByText("Use a longer one.")).toBeTruthy();
  });

  it("sends nothing without the current password, or when the new ones differ", async () => {
    const page = await openAccount();
    await page.user.click(
      screen.getByRole("button", { name: "Change the password" }),
    );
    expect(screen.getByText("Enter your current password.")).toBeTruthy();

    await fillIn(page, "something else");

    expect(screen.getByText("The passwords are not the same.")).toBeTruthy();
    expect(page.readChanges()).toEqual([]);
  });
});

describe("the user's sessions", () => {
  const readRow = (session: OwnSession) =>
    within(
      screen.getByRole("row", {
        name: new RegExp(formatTime(session.createdAt)),
      }),
    );

  it("shows when each was used, and which one is this", async () => {
    await openAccount();

    expect(readRow(CURRENT).getByText("This session")).toBeTruthy();
    expect(readRow(OTHER).getByText(formatTime(OTHER.lastUsedAt))).toBeTruthy();
    expect(readRow(OTHER).queryByText("This session")).toBeNull();
  });

  it.each([
    ["ends another one", NO_CONTENT],
    ["accepts that it had already ended", fail("not_found")],
  ])("%s, and stays on the page", async (_name, answer) => {
    const page = await openAccount(answer);
    page.sessions.pop();

    await page.user.click(readRow(OTHER).getByRole("button", { name: "End" }));

    const notice = await screen.findByText("The session was ended");
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(page.readChanges()).toEqual([
      [`DELETE /v1/platform/sessions/${OTHER.id}`, undefined],
    ]);
    // A keyboard user goes on from there, and not from the top of the page.
    await waitFor(() =>
      expect(document.activeElement?.contains(notice)).toBe(true),
    );
    expect(document.activeElement).not.toBe(document.body);
  });

  it("says when a session was not ended", async () => {
    const page = await openAccount(fail("internal_error"));

    await page.user.click(readRow(OTHER).getByRole("button", { name: "End" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "The session was not ended",
    );
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("signs out to end this one", async () => {
    const page = await openAccount(NO_CONTENT);

    await page.user.click(
      readRow(CURRENT).getByRole("button", { name: "Sign out" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Platform sign-in" }),
    ).toBeTruthy();
    expect(page.readChanges()).toEqual([
      ["DELETE /v1/platform/sessions/current", undefined],
    ]);
  });
});
