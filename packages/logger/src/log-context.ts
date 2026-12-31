import { AsyncLocalStorage } from "node:async_hooks";
import { ADDABLE_IDS } from "./constants/log-context.js";

type AddableIds = { [Name in (typeof ADDABLE_IDS)[number]]?: string };

type LogContext = AddableIds & { readonly requestId: string };

const storage = new AsyncLocalStorage<LogContext>();

export function runWithLogContext<Result>(
  requestId: string,
  work: () => Result,
): Result {
  return storage.run({ requestId }, work);
}

// Changes the context in place, so that listeners registered earlier see it too.
export function addLogContext(ids: AddableIds): void {
  const context = storage.getStore();
  for (const name of ADDABLE_IDS) {
    const id = ids[name];
    if (context && id !== undefined) {
      context[name] = id;
    }
  }
}

export function readLogContext(): Partial<LogContext> {
  return { ...storage.getStore() };
}
