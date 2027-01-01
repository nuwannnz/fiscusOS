import { expect, test } from "@playwright/test";
import { BUILT_ADDRESS } from "./constants/built-page.js";
import { collectErrors } from "./helpers/collect-errors.js";
import { findViolations } from "./helpers/find-violations.js";
import { pageHeading } from "./helpers/page-heading.js";

for (const { name, address } of [
  { name: "development", address: "/" },
  { name: "built", address: `${BUILT_ADDRESS}/` },
]) {
  test(`the ${name} page opens without errors, and its policy blocks inline code`, async ({
    page,
  }) => {
    const errors = collectErrors(page);

    await page.goto(address);
    await expect(pageHeading(page)).toBeVisible();
    expect(await page.evaluate(() => document.fonts.ready.then(Boolean))).toBe(
      true,
    );
    expect(errors).toEqual([]);

    await page.evaluate(() => {
      const script = document.createElement("script");
      script.textContent = "document.title = 'Injected'";
      document.head.append(script);
    });
    expect(await page.title()).toBe("fiscusOS");
    expect(errors.join()).toContain("Content Security Policy");
  });
}

test("an unknown address leads back to the home page by keyboard", async ({
  page,
}) => {
  await page.goto("/nowhere");
  await expect(pageHeading(page, "Page not found")).toBeVisible();
  expect(await findViolations(page)).toEqual([]);

  await page.getByRole("link", { name: "go to the home page" }).focus();
  await page.keyboard.press("Enter");

  await expect(pageHeading(page)).toBeVisible();
  await expect(page.getByRole("main")).toBeFocused();
});

test("the page has no accessibility violations", async ({ page }) => {
  await page.goto("/");
  await expect(pageHeading(page)).toBeVisible();

  expect(await findViolations(page)).toEqual([]);
});
