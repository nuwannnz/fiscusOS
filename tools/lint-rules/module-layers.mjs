import { classifySource, classifyTarget } from "./helpers/classify-import.mjs";
import { findProblem } from "./helpers/find-problem.mjs";
import { findWorkspaceRoot } from "./helpers/find-workspace-root.mjs";

export default {
  meta: {
    type: "problem",
    messages: { forbidden: "'{{specifier}}' is not allowed: {{reason}}." },
  },
  create(context) {
    const source = classifySource(
      findWorkspaceRoot(context.filename),
      context.filename,
    );
    const check = (node) => {
      const specifier = node.source?.value;
      if (typeof specifier !== "string") return;
      const target = classifyTarget(source, context.filename, specifier);
      const reason = findProblem(source, target, specifier);
      if (reason) {
        context.report({
          node,
          messageId: "forbidden",
          data: { specifier, reason },
        });
      }
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};
