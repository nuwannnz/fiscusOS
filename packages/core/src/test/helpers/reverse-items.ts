export function reverseItems<Item>(items: readonly Item[]): Item[] {
  return [...items].reverse();
}
