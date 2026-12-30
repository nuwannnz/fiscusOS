import nxPlugin from "@nx/eslint-plugin";

const nxRule = nxPlugin.rules["enforce-module-boundaries"];

export default {
  ...nxRule,
  meta: {
    ...nxRule.meta,
    messages: {
      ...nxRule.meta.messages,
      notChecked:
        "Project boundaries were not checked: Nx has no project graph. Run `pnpm lint`.",
    },
  },
  create(context) {
    const visitors = nxRule.create(context);
    if (Object.keys(visitors).length > 0) return visitors;
    return {
      Program(node) {
        context.report({ node, messageId: "notChecked" });
      },
    };
  },
};
