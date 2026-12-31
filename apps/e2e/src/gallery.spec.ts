import { expect, test } from "@playwright/test";
import { GALLERY_ADDRESS, OVERLAYS, THEMES } from "./constants/gallery.js";
import { findViolations } from "./helpers/find-violations.js";

for (const theme of THEMES) {
  test.describe(`the component gallery in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test.beforeEach(async ({ page }) => {
      await page.goto(GALLERY_ADDRESS);
      await expect(
        page.getByRole("region", { name: "Invoices" }),
      ).toBeVisible();
    });

    test("is accessible and fits the screen", async ({ page }) => {
      expect(await findViolations(page)).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    for (const { button, opens } of OVERLAYS) {
      test(`${button} opens a ${opens} by keyboard and closes`, async ({
        page,
      }) => {
        const trigger = page.getByRole("button", { name: button }).first();
        await trigger.focus();
        await page.keyboard.press("Enter");
        const overlay = page.getByRole(opens);
        await expect(overlay).toBeVisible();
        expect(await findViolations(page)).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(overlay).toBeHidden();
        await expect(trigger).toBeFocused();
      });
    }
  });
}

test("an error in a line is never cut off", async ({ page }) => {
  await page.goto(GALLERY_ADDRESS);
  const error = page.getByText("Use digits, such as 12.00.");
  await expect(error).toBeVisible();
  const hidden = await error.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(hidden).toBeLessThanOrEqual(0);
});
