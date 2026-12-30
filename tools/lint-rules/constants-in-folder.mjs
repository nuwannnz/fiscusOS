import { isLiteralValue } from "./helpers/is-literal-value.mjs";

export default {
  meta: {
    type: "problem",
    messages: { misplaced: "Move this constant into a constants/ folder." },
  },
  create(context) {
    const check = (declaration) => {
      for (const declarator of declaration.declarations) {
        if (isLiteralValue(declarator.init)) {
          context.report({ node: declarator, messageId: "misplaced" });
        }
      }
    };
    return {
      "Program > VariableDeclaration[kind='const']": check,
      "Program > ExportNamedDeclaration > VariableDeclaration[kind='const']":
        check,
    };
  },
};
