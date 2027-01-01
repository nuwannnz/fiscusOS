import { expect, test } from "@playwright/test";
import { NEW_PASSWORD } from "./constants/emailed-link.js";
import { PLATFORM_PASSWORD } from "./constants/platform-user.js";
import { collectErrors } from "./helpers/collect-errors.js";
import { findViolations } from "./helpers/find-violations.js";
import { openMailbox } from "./helpers/open-mailbox.js";
import { pageHeading } from "./helpers/page-heading.js";
import { addPlatformUser } from "./helpers/platform-user.js";
import { signIn } from "./helpers/sign-in.js";

let user: ReturnType<typeof addPlatformUser>;

test.beforeEach(() => {
  user = addPlatformUser();
});

test.afterEach(() => {
  user.remove();
});

test("a user ends another session and changes their password by keyboard", async ({
  page,
  browser,
  baseURL,
}) => {
  test.slow();
  const errors = collectErrors(page);
  const context = await browser.newContext({ baseURL: String(baseURL) });
  const other = await context.newPage();
  await signIn(other, user.email, PLATFORM_PASSWORD);
  await signIn(page, user.email, PLATFORM_PASSWORD);

  await page.getByRole("button", { name: "Account" }).press("Enter");
  await page.getByRole("menuitem", { name: "Your account" }).press("Enter");
  await expect(pageHeading(page, "Your account")).toBeVisible();
  await expect(page.getByText("This session")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);

  // Arrow keys move between the rows of a table, and then between its cells.
  await page.getByRole("button", { name: "Change the password" }).focus();
  for (const key of ["Tab", "ArrowDown", "ArrowLeft"]) {
    await page.keyboard.press(key);
  }
  await expect(page.getByRole("button", { name: "End" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("The session was ended")).toBeVisible();
  await expect(page.getByRole("button", { name: "End" })).toHaveCount(0);
  expect(await findViolations(page)).toEqual([]);
  await other.reload();
  await expect(pageHeading(other, "Platform sign-in")).toBeVisible();

  await signIn(other, user.email, PLATFORM_PASSWORD);
  await page.getByLabel("Current password").focus();
  await page.keyboard.type(PLATFORM_PASSWORD);
  await page.keyboard.press("Tab");
  await page.keyboard.type(NEW_PASSWORD);
  await page.keyboard.press("Tab");
  await page.keyboard.type(NEW_PASSWORD);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Your password was changed")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);
  expect(errors).toEqual([]);

  await page.reload();
  await expect(pageHeading(page, "Your account")).toBeVisible();
  await other.reload();
  await expect(pageHeading(other, "Platform sign-in")).toBeVisible();
  await signIn(other, user.email, NEW_PASSWORD);
  await context.close();
});

test("a user who forgot their password chooses a new one by email", async ({
  page,
  browser,
  baseURL,
  request,
}) => {
  test.slow();
  const context = await browser.newContext({ baseURL: String(baseURL) });
  const other = await context.newPage();
  await signIn(other, user.email, PLATFORM_PASSWORD);

  await page.goto("/platform/sign-in");
  await page
    .getByRole("link", { name: "Forgotten your password?" })
    .press("Enter");
  await expect(pageHeading(page, "Forgotten password")).toBeVisible();
  await page.getByLabel("Email address").fill(user.email);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Check your email")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);

  const readLinks = openMailbox(request, user.email);
  await expect.poll(async () => (await readLinks()).length).toBe(1);
  const [link = ""] = await readLinks();
  const choose = async () => {
    await page.goto("/");
    await page.goto(link);
    await expect(pageHeading(page, "Choose a new password")).toBeVisible();
    await page.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Repeat the password").fill(NEW_PASSWORD);
    await page.keyboard.press("Enter");
  };
  await choose();
  await expect(page.getByText("Your password is set")).toBeVisible();
  await other.reload();
  await expect(pageHeading(other, "Platform sign-in")).toBeVisible();
  await context.close();

  await choose();
  await expect(page.getByRole("alert")).toContainText("Ask for a new one.");
  expect(await findViolations(page)).toEqual([]);
  await signIn(page, user.email, NEW_PASSWORD);
});
