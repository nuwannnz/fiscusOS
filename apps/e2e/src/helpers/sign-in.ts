import { expect, type Page } from "@playwright/test";
import { pageHeading } from "./page-heading.js";

export const signIn = async (page: Page, email: string, password: string) => {
  await page.goto("/platform/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).press("Enter");
  await expect(pageHeading(page, "Platform home")).toBeVisible();
};
