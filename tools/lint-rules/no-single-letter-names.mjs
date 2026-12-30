const isChecked = ({ type, node }) =>
  ["Variable", "Parameter", "CatchClause"].includes(type) ||
  ["TSTypeParameter", "TSMappedType"].includes(node.type);

export default {
  meta: {
    type: "problem",
    messages: { short: "'{{name}}' is a single-letter name." },
  },
  create(context) {
    return {
      Program() {
        const names = new Set(
          context.sourceCode.scopeManager.scopes
            .flatMap((scope) => scope.variables)
            .flatMap((variable) => variable.defs)
            .filter(isChecked)
            .map((definition) => definition.name),
        );
        for (const node of names) {
          if (node.type === "Identifier" && [...node.name].length === 1) {
            context.report({
              node,
              messageId: "short",
              data: { name: node.name },
            });
          }
        }
      },
    };
  },
};
