import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Answer,
  answerInTurn,
} from "../../api/test/helpers/answer-in-turn.js";
import { routes } from "../../routes.js";
import { openPage } from "../../test/helpers/open-page.js";
import {
  fail,
  NO_CONTENT,
  SIGNED_IN,
} from "../platform/test/constants/answers.js";
import { ADA, GRACE, listOf } from "./test/constants/users.js";

const heading = (name: string) =>
  screen.findByRole("heading", { level: 1, name });

/** The session and the users are loaded together, so answers go by address. */
const answerPages = (users: Answer, ...changes: Answer[]) => {
  const fake = answerInTurn();
  fake.mockImplementation(async (address, init) => {
    const answer =
      init?.method !== "GET"
        ? changes.shift()
        : address === "/v1/platform/users"
          ? users
          : SIGNED_IN;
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

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
});

const typePassword = async (user: ReturnType<typeof openPage>["user"]) => {
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByLabelText("Your password"), "a password{Enter}");
};

describe("the users page", () => {
  it("lists everyone, and is in the menu of an admin", async () => {
    answerPages(listOf(ADA, GRACE));
    openPage(routes, "/platform/users");

    await heading("Platform users");

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.map(({ textContent }) => textContent)).toEqual([
      "Adaada@example.comPlatform adminActive",
      "Gracegrace@example.comPlatform staffInvited",
    ]);
    expect(
      screen.getByRole("link", { name: "Users" }).getAttribute("aria-current"),
    ).toBe("page");
  });

  it("says that staff have no access, and hides it from their menu", async () => {
    const staff = {
      ...SIGNED_IN,
      body: { user: { ...ADA, role: "platform-staff" } },
    };
    const { fake } = answerPages(listOf());
    fake.mockImplementation(async (address) => {
      const { status, body } =
        address === "/v1/platform/users" ? fail("forbidden") : staff;
      return new Response(JSON.stringify(body), { status });
    });
    openPage(routes, "/platform/users");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "You do not have access to this.",
    );
    expect(screen.queryByRole("link", { name: "Users" })).toBeNull();
  });
});

describe("the invitation form", () => {
  const sendInvitation = async (...answers: Answer[]) => {
    const api = answerPages(listOf(ADA, GRACE), ...answers);
    const { user } = openPage(routes, "/platform/users/invite");
    await heading("Invite a user");
    await user.type(screen.getByLabelText("Name"), "Grace");
    await user.type(
      screen.getByLabelText("Email address"),
      "grace@example.com",
    );
    await user.keyboard("{Enter}");
    await typePassword(user);
    return { ...api, user };
  };

  const sent = (isSent: boolean) => ({
    status: 200,
    body: { id: GRACE.id, isSent },
  });

  it("invites staff unless another role is chosen, and shows the new user", async () => {
    const { readChanges } = await sendInvitation(sent(true));

    await heading("Grace");
    expect(screen.getByText("The invitation was sent")).toBeTruthy();
    expect(readChanges()).toEqual([
      [
        "POST /v1/platform/users",
        {
          name: "Grace",
          email: "grace@example.com",
          role: "platform-staff",
          currentPassword: "a password",
        },
      ],
    ]);
  });

  it("says when the email was not sent, and sends it again", async () => {
    const { user, readChanges } = await sendInvitation(sent(false), sent(true));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "The email was not sent",
    );

    await user.click(
      screen.getByRole("button", { name: "Send a new invitation" }),
    );
    await typePassword(user);

    expect(await screen.findByText("The invitation was sent")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(readChanges().at(-1)).toEqual([
      `POST /v1/platform/users/${GRACE.id}/invitation`,
      { currentPassword: "a password" },
    ]);
  });

  it("invites nobody with a wrong password, and lets the admin try again", async () => {
    const { user } = await sendInvitation(fail("wrong_password"), sent(true));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Nobody was invited",
    );
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await heading("Grace")).toBeTruthy();
  });

  it("shows what is wrong beside its field, and keeps what was typed", async () => {
    const { status, body } = fail("invalid_request");
    await sendInvitation({
      status,
      body: {
        ...(body as object),
        fields: [{ field: "body.email", message: "Use a valid address." }],
      },
    });

    expect(await screen.findByText("Use a valid address.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Grace");
  });
});

describe("a user's page", () => {
  const openGrace = async (...answers: Answer[]) => {
    const api = answerPages(
      listOf(ADA, { ...GRACE, status: "active" }),
      ...answers,
    );
    const page = openPage(routes, `/platform/users/${GRACE.id}`);
    await heading("Grace");
    return { ...api, ...page };
  };

  const confirm = async (
    { user }: Awaited<ReturnType<typeof openGrace>>,
    button: string,
  ) => {
    await user.click(screen.getByRole("button", { name: button }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: button }));
    expect(dialog.getByText("Enter your password.")).toBeTruthy();
    await user.type(
      dialog.getByLabelText("Your password"),
      "a password{Enter}",
    );
  };

  it("deactivates only with the admin's password, and returns to the list", async () => {
    const page = await openGrace(fail("wrong_password"), NO_CONTENT);
    await confirm(page, "Deactivate");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Your password is wrong.",
    );
    await page.user.click(screen.getByRole("button", { name: "Deactivate" }));

    await heading("Platform users");
    expect(screen.queryByRole("dialog")).toBeNull();
    const change = [
      `POST /v1/platform/users/${GRACE.id}/deactivation`,
      { currentPassword: "a password" },
    ];
    expect(page.readChanges()).toEqual([change, change]);
  });

  it("changes the role", async () => {
    const page = await openGrace(NO_CONTENT);
    expect(
      screen.getByRole("button", { name: "Change the role" }),
    ).toHaveProperty("disabled", true);
    await page.user.click(screen.getByRole("button", { name: /Role/ }));
    await page.user.click(
      await screen.findByRole("option", { name: "Platform admin" }),
    );
    await confirm(page, "Change the role");

    await heading("Platform users");
    expect(page.readChanges()).toEqual([
      [
        `PUT /v1/platform/users/${GRACE.id}/role`,
        { role: "platform-admin", currentPassword: "a password" },
      ],
    ]);
  });

  it("leads home after an admin changes their own access", async () => {
    const api = answerPages(listOf(ADA, GRACE), NO_CONTENT);
    const page = openPage(routes, `/platform/users/${ADA.id}`);
    await heading("Ada");

    await confirm({ ...api, ...page }, "Deactivate");

    expect(await heading("Platform home")).toBeTruthy();
  });

  it("offers nothing for a deactivated user", async () => {
    answerPages(listOf({ ...GRACE, status: "deactivated" }));
    openPage(routes, `/platform/users/${GRACE.id}`);
    await heading("Grace");

    expect(screen.queryByRole("button", { name: "Deactivate" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Send a new invitation" }),
    ).toBeNull();
  });

  it("is not found for an unknown user", async () => {
    answerPages(listOf(ADA));
    openPage(routes, "/platform/users/unknown");

    expect(await heading("Page not found")).toBeTruthy();
  });
});
