export const isLiteralValue = (node) => {
  switch (node?.type) {
    case "Literal":
      return true;
    case "TemplateLiteral":
      return node.expressions.length === 0;
    case "UnaryExpression":
      return (
        ["-", "+"].includes(node.operator) && isLiteralValue(node.argument)
      );
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSTypeAssertion":
    case "TSNonNullExpression":
      return isLiteralValue(node.expression);
    case "ArrayExpression":
      return node.elements.length > 0 && node.elements.every(isLiteralValue);
    case "ObjectExpression":
      return (
        node.properties.length > 0 &&
        node.properties.every(
          (property) =>
            property.type === "Property" &&
            (!property.computed || isLiteralValue(property.key)) &&
            isLiteralValue(property.value),
        )
      );
    default:
      return false;
  }
};
