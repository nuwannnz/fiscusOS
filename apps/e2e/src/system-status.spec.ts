import { expect, test } from "@playwright/test";
import { collectErrors } from "./helpers/collect-errors.js";
import { findViolations } from "./helpers/find-violations.js";
import { pageHeading } from "./helpers/page-heading.js";

test("the status page reads the database through the API, by keyboard", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await page.getByRole("link", { name: "System status" }).focus();
  await page.keyboard.press("Enter");

  await expect(pageHeading(page, "System status")).toBeVisible();
  await expect(page.getByText("Everything is working.")).toBeVisible();
  await expect(page.getByRole("definition")).toHaveText([
    "Available",
    "Available",
  ]);
  expect(await findViolations(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test("the status page says when the API gives no answer, and can check again", async ({
  page,
}) => {
  await page.route("**/v1/status", (route) => route.abort());
  await page.goto("/status");

  await expect(page.getByRole("definition")).toHaveText([
    "Unavailable",
    "Not known",
  ]);
  expect(await findViolations(page)).toEqual([]);

  await page.unroute("**/v1/status");
  await page.getByRole("button", { name: "Check again" }).press("Enter");
  await expect(page.getByText("Everything is working.")).toBeVisible();
});
