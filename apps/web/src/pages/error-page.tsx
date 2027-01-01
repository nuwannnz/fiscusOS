import { Button, Notice } from "@fiscus-os/ui";
import {
  isRouteErrorResponse,
  useRevalidator,
  useRouteError,
} from "react-router";
import { ApiFailure } from "../api/api-failure.js";
import { Page } from "../shell/page.js";
import { NotFoundPage } from "./not-found-page.js";

export const ErrorPage = () => {
  const error = useRouteError();
  const { revalidate, state } = useRevalidator();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }
  // Any other error is a mistake in the code, and its text helps nobody here.
  const failure = error instanceof ApiFailure ? error : undefined;
  return (
    <Page title="Something went wrong">
      <Notice
        tone="negative"
        isUrgent
        title="This page could not be shown"
        action={
          <Button
            isPending={state === "loading"}
            onPress={() => void revalidate()}
          >
            Try again
          </Button>
        }
      >
        {failure?.message ??
          "Try again. If it keeps happening, reload the page."}
        {failure?.requestId && ` Request ID: ${failure.requestId}`}
      </Notice>
    </Page>
  );
};
