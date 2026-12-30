export const isChecked = ({ type, node }) =>
  ["Variable", "Parameter", "CatchClause"].includes(type) ||
  ["TSTypeParameter", "TSMappedType"].includes(node.type);
