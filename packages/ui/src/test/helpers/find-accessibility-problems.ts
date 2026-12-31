import axe from "axe-core";

export const findAccessibilityProblems = async (container: Element) => {
  const { violations } = await axe.run(container, {
    // jsdom has no layout, so colours are checked in tokens.test.ts instead.
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return violations.map(({ id, nodes }) => ({
    id,
    html: nodes.map((node) => node.html),
  }));
};
