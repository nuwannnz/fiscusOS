export function spellName(camelCase: string): string[] {
  const snakeCase = camelCase.replace(/[A-Z]/g, "_$&").toLowerCase();
  const kebabCase = snakeCase.replaceAll("_", "-");
  return [camelCase, snakeCase, kebabCase, snakeCase.toUpperCase()];
}
