import { ApiError } from "@fiscus-os/contracts/nest";
import { InvalidValueError } from "../../application/find-platform-session.js";

type Readers = Readonly<Record<string, () => unknown>>;

/** Converts the fields of a body, and refuses every invalid one together. */
export const readFields = <Fields extends Readers>(
  readers: Fields,
): { [Name in keyof Fields]: ReturnType<Fields[Name]> } => {
  const problems: { field: string; message: string }[] = [];
  const values = Object.entries(readers).map(([name, read]) => {
    try {
      return [name, read()];
    } catch (error) {
      if (!(error instanceof InvalidValueError)) throw error;
      // Its message never repeats the value.
      problems.push({ field: `body.${name}`, message: error.message });
      return [name, undefined];
    }
  });
  if (problems.length > 0) throw new ApiError("invalid_request", problems);
  return Object.fromEntries(values);
};
