import { SUGGESTIONS } from "./constants/raw-values.mjs";
import { findRawValues } from "./helpers/find-raw-values.mjs";

export default {
  meta: {
    type: "problem",
    messages: {
      raw: "fiscus-os/no-raw-values: raw '{{raw}}' in a public signature. Use a concrete type such as {{suggestion}}.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    const { program, esTreeNodeToTSNodeMap } = sourceCode.parserServices;
    return {
      Program(programNode) {
        const findings = findRawValues(
          program.getTypeChecker(),
          esTreeNodeToTSNodeMap.get(programNode),
        );
        for (const [node, raw] of findings) {
          context.report({
            loc: {
              start: sourceCode.getLocFromIndex(node.getStart()),
              end: sourceCode.getLocFromIndex(node.getEnd()),
            },
            messageId: "raw",
            data: { raw, suggestion: SUGGESTIONS[raw] },
          });
        }
      },
    };
  },
};
