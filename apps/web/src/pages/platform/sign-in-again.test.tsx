import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Answer,
  answerInTurn,
} from "../../api/test/helpers/answer-in-turn.js";
import { createPlatformRoute, createRoutes } from "../../routes.js";
import { openPage } from "../../test/helpers/open-page.js";
import {
  fail,
  NO_CONTENT,
  SIGNED_IN,
  signedInAs,
} from "./test/constants/answers.js";
import { addNote, SampleFormPage } from "./test/sample-form-page.js";

const EXPIRED = fail("not_signed_in");

const pages = createRoutes([
  {
    path: "platform",
    children: [
      { path: "sign-in", element: <h1>Sign-in page</h1> },
      createPlatformRoute([
        { index: true, element: <h1>Home page</h1> },
        { path: "notes", element: <SampleFormPage />, action: addNote },
      ]),
    ],
  },
]);

const readField = () =>
  screen.getByLabelText<HTMLInputElement>("Text", { exact: true }).value;

/** Fills in the form and sends it. The first answer loads the page. */
const sendForm = async (...answers: Answer[]) => {
  const sent = answerInTurn(SIGNED_IN, ...answers);
  const page = openPage(pages, "/platform/notes");
  await page.user.type(await screen.findByLabelText("Text"), "Pay rent");
  await page.user.click(screen.getByRole("button", { name: "Add note" }));
  const countNotes = () =>
    sent.mock.calls.filter(([address]) => address === "/v1/notes").length;
  return { ...page, sent, countNotes };
};

const signInAgain = async ({ user }: ReturnType<typeof openPage>) => {
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByLabelText("Email address"), "ada@example.com");
  await user.type(dialog.getByLabelText("Password"), "a password");
  await user.click(dialog.getByRole("button", { name: "Sign in" }));
};

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

describe("a form whose session has ended", () => {
  it("stays while the user signs in again, and is then sent once", async () => {
    const page = await sendForm(
      EXPIRED,
      NO_CONTENT,
      SIGNED_IN,
      NO_CONTENT,
      SIGNED_IN,
    );

    await screen.findByRole("dialog", { name: "Sign in again" });
    expect(screen.getByDisplayValue("Pay rent")).toBeTruthy();
    expect(page.countNotes()).toBe(0);
    await signInAgain(page);

    expect(await screen.findByText("The note was added.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(readField()).toBe("Pay rent");
    expect(page.countNotes()).toBe(1);
  });

  it("is sent again when the session ended just before it arrived", async () => {
    const page = await sendForm(
      ...[SIGNED_IN, EXPIRED],
      ...[NO_CONTENT, SIGNED_IN, NO_CONTENT, SIGNED_IN],
    );

    await signInAgain(page);

    expect(await screen.findByText("The note was added.")).toBeTruthy();
    expect(page.countNotes()).toBe(2);
  });

  it("is not sent again after any other failure, which could have saved it", async () => {
    // The connection is lost after the session was checked.
    const { countNotes } = await sendForm(SIGNED_IN);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "fiscusOS could not be reached.",
    );
    expect(readField()).toBe("Pay rent");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(countNotes()).toBe(1);
  });

  it("stays when signing in fails, which says why", async () => {
    const page = await sendForm(
      ...[EXPIRED, fail("sign_in_failed")],
      ...[NO_CONTENT, SIGNED_IN, NO_CONTENT, SIGNED_IN],
    );
    await signInAgain(page);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "The email address or password is wrong.",
    );
    await page.user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("The note was added.")).toBeTruthy();
  });

  it("stays when the user does not sign in, and can be sent later", async () => {
    const page = await sendForm(
      ...[EXPIRED, EXPIRED],
      ...[NO_CONTENT, SIGNED_IN, NO_CONTENT, SIGNED_IN],
    );
    await screen.findByRole("dialog");
    await page.user.keyboard("{Escape}");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Sign in to continue.",
    );
    expect(readField()).toBe("Pay rent");
    await page.user.click(screen.getByRole("button", { name: "Add note" }));
    await signInAgain(page);

    expect(await screen.findByText("The note was added.")).toBeTruthy();
    expect(page.countNotes()).toBe(1);
  });

  it("is discarded when a different user signs in", async () => {
    const grace = signedInAs("Grace");
    const page = await sendForm(EXPIRED, NO_CONTENT, grace, grace);

    await signInAgain(page);

    await screen.findByRole("heading", { name: "Home page" });
    expect(page.countNotes()).toBe(0);
    await page.router.navigate("/platform/notes");
    await screen.findByLabelText("Text");
    expect(readField()).toBe("");
  });

  it("is discarded when a different user has signed in from another tab", async () => {
    const grace = signedInAs("Grace");
    const { sent, countNotes } = await sendForm(grace, grace);

    await screen.findByRole("heading", { name: "Home page" });
    // Loaded for Ada, checked before sending, and loaded again for Grace.
    expect(sent).toHaveBeenCalledTimes(3);
    expect(countNotes()).toBe(0);
  });

  it("is not sent after the user has left it", async () => {
    const page = await sendForm(EXPIRED, SIGNED_IN);
    await screen.findByRole("dialog");

    await page.router.navigate("/platform");

    await screen.findByRole("heading", { name: "Home page" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(page.countNotes()).toBe(0);
  });
});
