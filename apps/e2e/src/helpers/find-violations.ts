import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { WCAG_TAGS } from "../constants/accessibility.js";

export const findViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  return violations.map(({ id, nodes }) => ({
    id,
    html: nodes.map((node) => node.html),
  }));
};
