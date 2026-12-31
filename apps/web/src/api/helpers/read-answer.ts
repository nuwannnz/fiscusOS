import { clientErrorFormat, type RouteDescription } from "@fiscus-os/contracts";
import { ApiFailure } from "../api-failure.js";

/** Returns the checked answer, and throws anything that is not one. */
export const readAnswer = async (
  { response: format }: RouteDescription,
  response: Response,
): Promise<unknown> => {
  if (response.ok && !format) {
    if (response.status === 204) return undefined;
    throw new Error(
      `Expected no content, but the status is ${response.status}`,
    );
  }
  const answer: unknown = await response.json();
  if (response.ok && format) return format.parse(answer);
  throw new ApiFailure(clientErrorFormat.parse(answer));
};
