import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { WCAG_TAGS } from "./constants/accessibility.js";
import { pageHeading } from "./helpers/page-heading.js";

test("the page loads and shows its heading", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  await expect(pageHeading(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("the page has no accessibility violations", async ({ page }) => {
  await page.goto("/");
  await expect(pageHeading(page)).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  expect(results.violations).toEqual([]);
});
