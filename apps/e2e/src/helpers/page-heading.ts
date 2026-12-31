import type { Page } from "@playwright/test";

export const pageHeading = (page: Page, name = "fiscusOS") =>
  page.getByRole("heading", { level: 1, name });
