import type { Page } from "@playwright/test";

export const pageHeading = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "fiscusOS" });
