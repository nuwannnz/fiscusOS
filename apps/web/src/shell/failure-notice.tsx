import { Notice } from "@fiscus-os/ui";
import type { ApiFailure } from "../api/api-failure.js";

export interface FailureNoticeProps {
  readonly title: string;
  readonly failure: ApiFailure;
}

/** Says that something the person did has failed, and how to fix it. */
export const FailureNotice = ({ title, failure }: FailureNoticeProps) => (
  <Notice tone="negative" isUrgent title={title}>
    {failure.message}
    {failure.code === "internal_error" &&
      failure.requestId &&
      ` Request ID: ${failure.requestId}`}
  </Notice>
);
