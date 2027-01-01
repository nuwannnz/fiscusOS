import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { answerInTurn } from "../../api/test/helpers/answer-in-turn.js";
import { routes } from "../../routes.js";
import { openPage } from "../../test/helpers/open-page.js";
import { fail, NO_CONTENT, SIGNED_IN } from "./test/constants/answers.js";

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });

const readCalls = (sent: ReturnType<typeof answerInTurn>) =>
  sent.mock.calls.map(([address, init]) => `${init?.method} ${address}`);

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

describe("the platform sign-in page", () => {
  const fillIn = async () => {
    const page = openPage(routes, "/platform/sign-in");
    await heading("Platform sign-in");
    await page.user.type(
      screen.getByLabelText("Email address"),
      "ada@example.com",
    );
    await page.user.type(screen.getByLabelText("Password"), "a password");
    return page;
  };

  it("leads to the home page, with the user's name, role and menu", async () => {
    const sent = answerInTurn(NO_CONTENT, SIGNED_IN);
    const { user } = await fillIn();

    await user.keyboard("{Enter}");

    await heading("Platform home");
    expect(document.activeElement).toBe(screen.getByRole("main"));
    expect(
      screen.getAllByRole("definition").map(({ textContent }) => textContent),
    ).toEqual(["Ada", "Platform admin"]);
    expect(
      screen.getByRole("navigation", { name: "fiscusOS platform" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Account" })).toBeTruthy();
    expect(readCalls(sent)).toEqual([
      "POST /v1/platform/sessions",
      "GET /v1/platform/sessions/current",
    ]);
    expect(sent.mock.calls[0]?.[1]?.body).toBe(
      '{"email":"ada@example.com","password":"a password"}',
    );
  });

  it("says why it failed, and keeps what was typed", async () => {
    answerInTurn(fail("sign_in_failed"), NO_CONTENT, SIGNED_IN);
    const { user } = await fillIn();

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "The email address or password is wrong.",
    );
    expect(screen.getByLabelText("Email address")).toHaveProperty(
      "value",
      "ada@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await heading("Platform home")).toBeTruthy();
  });

  it("asks for what is missing, and sends nothing", async () => {
    const sent = answerInTurn();
    const { user } = openPage(routes, "/platform/sign-in");
    await heading("Platform sign-in");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByText("Enter your email address.")).toBeTruthy();
    expect(screen.getByText("Enter your password.")).toBeTruthy();
    expect(sent).not.toHaveBeenCalled();
  });
});

describe("the platform home page", () => {
  it("leads to the sign-in page when nobody is signed in", async () => {
    answerInTurn(fail("not_signed_in"));
    openPage(routes, "/platform");

    expect(await heading("Platform sign-in")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Account" })).toBeNull();
  });

  it("shows any other failure", async () => {
    answerInTurn(fail("internal_error"));
    openPage(routes, "/platform");

    expect(await heading("Something went wrong")).toBeTruthy();
  });

  const signOut = async () => {
    const { user } = openPage(routes, "/platform");
    await heading("Platform home");
    await user.click(screen.getByRole("button", { name: "Account" }));
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }));
  };

  it.each([
    ["signs out", NO_CONTENT],
    ["accepts that the session had already ended", fail("not_signed_in")],
  ])("%s, and leads to the sign-in page", async (_name, answer) => {
    const sent = answerInTurn(SIGNED_IN, answer);

    await signOut();

    expect(await heading("Platform sign-in")).toBeTruthy();
    expect(readCalls(sent).at(-1)).toBe("DELETE /v1/platform/sessions/current");
  });

  it("says that the user is still signed in when signing out fails", async () => {
    answerInTurn(SIGNED_IN, fail("internal_error"), SIGNED_IN);

    await signOut();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("You are still signed in");
    expect(alert.textContent).toContain("Request ID: request-1");
    expect(await heading("Platform home")).toBeTruthy();
  });
});
