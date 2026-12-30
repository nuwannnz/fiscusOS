import nxPlugin from "@nx/eslint-plugin";
import { isInProject } from "./helpers/is-in-project.mjs";

const nxRule = nxPlugin.rules["enforce-module-boundaries"];

export default {
  ...nxRule,
  meta: {
    ...nxRule.meta,
    messages: {
      ...nxRule.meta.messages,
      notChecked:
        "Project boundaries were not checked: Nx has no project graph. Run `pnpm lint`.",
      noProject:
        "Project boundaries were not checked: this file belongs to no Nx project. Add a package.json.",
    },
  },
  create(context) {
    const visitors = nxRule.create(context);
    const reportUnchecked = (messageId) => ({
      Program(node) {
        context.report({ node, messageId });
      },
    });
    if (Object.keys(visitors).length === 0) {
      return reportUnchecked("notChecked");
    }
    // The Nx rule loads this graph, and ignores files outside its projects.
    const projects = Object.values(globalThis.projectGraph.nodes);
    if (!isInProject(projects, context.filename)) {
      return reportUnchecked("noProject");
    }
    return visitors;
  },
};
