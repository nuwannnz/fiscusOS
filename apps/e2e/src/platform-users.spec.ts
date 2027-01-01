import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { NEW_PASSWORD } from "./constants/emailed-link.js";
import { PLATFORM_PASSWORD } from "./constants/platform-user.js";
import { collectErrors } from "./helpers/collect-errors.js";
import { findViolations } from "./helpers/find-violations.js";
import { openMailbox } from "./helpers/open-mailbox.js";
import { pageHeading } from "./helpers/page-heading.js";
import {
  addPlatformUser,
  removePlatformUser,
} from "./helpers/platform-user.js";
import { signIn } from "./helpers/sign-in.js";

let admin: ReturnType<typeof addPlatformUser>;
let email: string;
// Tests run at the same time, and see each other's users.
let name: string;

const confirmPassword = async (page: Page) => {
  const password = page.getByLabel("Your password");
  await expect(password).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(password).toBeFocused();
  await page.keyboard.type(PLATFORM_PASSWORD);
  await page.keyboard.press("Enter");
  await expect(password).toBeHidden();
};

test.beforeEach(() => {
  admin = addPlatformUser("platform-admin");
  const id = randomUUID();
  email = `${id}@example.com`;
  name = `Grace ${id}`;
});

test.afterEach(() => {
  removePlatformUser(email);
  admin.remove();
});

test("an admin invites a staff user by email, who has no admin access and loses all of it when deactivated", async ({
  page,
  browser,
  baseURL,
  request,
}) => {
  // The whole journey, in two browsers.
  test.slow();
  const errors = collectErrors(page);
  await signIn(page, admin.email, PLATFORM_PASSWORD);
  await page.getByRole("link", { name: "Users" }).press("Enter");
  await expect(pageHeading(page, "Platform users")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);

  await page.getByRole("link", { name: "Invite a user" }).press("Enter");
  await expect(pageHeading(page, "Invite a user")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);
  await page.getByLabel("Name").focus();
  await page.keyboard.type(name);
  await page.keyboard.press("Tab");
  await page.keyboard.type(email);
  await page.keyboard.press("Enter");
  await confirmPassword(page);

  await expect(pageHeading(page, name)).toBeVisible();
  await expect(page.getByText("The invitation was sent")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);
  await page
    .getByRole("button", { name: "Send a new invitation" })
    .press("Enter");
  await confirmPassword(page);
  const readInvitations = openMailbox(request, email);
  await expect.poll(async () => (await readInvitations()).length).toBe(2);
  const [newest = "", cancelled = ""] = await readInvitations();

  const context = await browser.newContext({ baseURL: String(baseURL) });
  const staff = await context.newPage();
  const accept = async (link: string) => {
    // A change after the # alone would not load the page again.
    await staff.goto("/");
    await staff.goto(link);
    await staff.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
    await staff.getByLabel("Repeat the password").fill(NEW_PASSWORD);
    await staff.keyboard.press("Enter");
  };
  await accept(cancelled);
  await expect(staff.getByRole("alert")).toContainText("Ask for a new one.");
  expect(await findViolations(staff)).toEqual([]);
  await accept(newest);
  await expect(staff.getByText("Your password is set")).toBeVisible();
  await signIn(staff, email, NEW_PASSWORD);
  await expect(staff.getByRole("link", { name: "Users" })).toHaveCount(0);
  await staff.goto("/platform/users");
  await expect(staff.getByRole("alert")).toContainText(
    "You do not have access to this.",
  );

  await page.reload();
  await page.getByRole("button", { name: "Deactivate" }).press("Enter");
  await expect(page.getByLabel("Your password")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);
  await confirmPassword(page);
  await expect(pageHeading(page, "Platform users")).toBeVisible();
  await expect(page.getByRole("row", { name })).toContainText("Deactivated");
  expect(errors).toEqual([]);

  await staff.goto("/platform");
  await expect(pageHeading(staff, "Platform sign-in")).toBeVisible();
  await context.close();
});

test("a change whose session has ended is sent after signing in again, over its dialog", async ({
  page,
}) => {
  await signIn(page, admin.email, PLATFORM_PASSWORD);
  await page.goto("/platform/users/invite");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email address").fill(email);
  await page.keyboard.press("Enter");
  await confirmPassword(page);
  await expect(pageHeading(page, name)).toBeVisible();

  await page.getByRole("button", { name: "Platform staff" }).press("Enter");
  await page.getByRole("option", { name: "Platform admin" }).press("Enter");
  await page.getByRole("button", { name: "Change the role" }).press("Enter");
  await page.getByLabel("Your password").fill(PLATFORM_PASSWORD);
  admin.passTime(120);
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Sign in again" });
  await dialog.getByLabel("Email address").fill(admin.email);
  await dialog.getByLabel("Password").fill(PLATFORM_PASSWORD);
  await page.keyboard.press("Enter");

  await expect(pageHeading(page, "Platform users")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("row", { name })).toContainText("Platform admin");
});
