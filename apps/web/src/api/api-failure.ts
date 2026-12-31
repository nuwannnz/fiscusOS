import type { InvalidField } from "@fiscus-os/contracts";
import { CLIENT_ERRORS } from "./constants/client-errors.js";

interface FailureDetails {
  /** One of the API's codes, one of the client's, or one newer than this page. */
  readonly code: string;
  readonly message: string;
  readonly requestId?: string | undefined;
  readonly fields?: readonly InvalidField[] | undefined;
}

/** A request that failed. Its message is safe to show. */
export class ApiFailure extends Error {
  readonly code: string;
  readonly requestId: string | undefined;
  readonly fields: readonly InvalidField[];

  constructor(details: FailureDetails, options?: ErrorOptions) {
    super(details.message, options);
    this.name = "ApiFailure";
    this.code = details.code;
    this.requestId = details.requestId;
    this.fields = details.fields ?? [];
  }

  static fromClient(
    code: keyof typeof CLIENT_ERRORS,
    cause: unknown,
    requestId?: string,
  ) {
    return new ApiFailure(
      { code, message: CLIENT_ERRORS[code], requestId },
      { cause },
    );
  }
}
