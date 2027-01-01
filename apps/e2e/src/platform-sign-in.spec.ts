import { expect, test } from "@playwright/test";
import { PLATFORM_PASSWORD } from "./constants/platform-user.js";
import { collectErrors } from "./helpers/collect-errors.js";
import { findViolations } from "./helpers/find-violations.js";
import { pageHeading } from "./helpers/page-heading.js";
import { addPlatformUser } from "./helpers/platform-user.js";

let user: ReturnType<typeof addPlatformUser>;

test.beforeAll(() => {
  user = addPlatformUser();
});

test.afterAll(() => {
  user.remove();
});

test("a platform user signs in and out by keyboard, and a copied cookie then stops working", async ({
  page,
  context,
  playwright,
  baseURL,
}) => {
  const errors = collectErrors(page);
  await page.goto("/platform/sign-in");
  await expect(pageHeading(page, "Platform sign-in")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);

  await page.getByLabel("Email address").focus();
  await page.keyboard.type(user.email);
  await page.keyboard.press("Tab");
  await page.keyboard.type(PLATFORM_PASSWORD);
  await page.keyboard.press("Enter");

  await expect(pageHeading(page, "Platform home")).toBeVisible();
  await expect(page.getByRole("definition")).toHaveText([
    "Ada Lovelace",
    "Platform staff",
  ]);
  await expect(page.getByRole("main")).toBeFocused();
  expect(await findViolations(page)).toEqual([]);

  await page.reload();
  await expect(pageHeading(page, "Platform home")).toBeVisible();

  const [cookie] = await context.cookies();
  const copy = await playwright.request.newContext({
    baseURL: String(baseURL),
    extraHTTPHeaders: { Cookie: `${cookie?.name}=${cookie?.value}` },
  });
  const readSession = async () =>
    (await copy.get("/v1/platform/sessions/current")).status();
  expect(await readSession()).toBe(200);

  await page.getByRole("button", { name: "Account" }).press("Enter");
  await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(pageHeading(page, "Platform sign-in")).toBeVisible();
  expect(await readSession()).toBe(401);
  await copy.dispose();
  expect(await context.cookies()).toEqual([]);
  expect(errors).toEqual([]);

  await page.goto("/platform");
  await expect(pageHeading(page, "Platform sign-in")).toBeVisible();
});

test("a failed sign-in says why, and keeps the email address", async ({
  page,
}) => {
  await page.goto("/platform/sign-in");
  await page.getByLabel("Email address").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).press("Enter");

  await expect(page.getByRole("alert")).toContainText(
    "The email address or password is wrong.",
  );
  await expect(page.getByLabel("Email address")).toHaveValue(
    "nobody@example.com",
  );
  expect(await findViolations(page)).toEqual([]);
});
