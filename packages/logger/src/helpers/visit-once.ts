import { CIRCULAR } from "../constants/placeholders.js";

export function visitOnce(
  value: object,
  around: Set<object>,
  visit: () => unknown,
): unknown {
  if (around.has(value)) {
    return CIRCULAR;
  }
  around.add(value);
  try {
    return visit();
  } finally {
    around.delete(value);
  }
}
