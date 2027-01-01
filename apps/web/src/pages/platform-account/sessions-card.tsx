import { Button, Card, DataTable, Notice, StatusChip } from "@fiscus-os/ui";
import { useEffect, useRef } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { ApiFailure } from "../../api/api-failure.js";
import { FailureNotice } from "../../shell/failure-notice.js";
import {
  PLATFORM_ACCOUNT,
  PLATFORM_SIGN_OUT,
} from "../platform/constants/platform.js";
import type { endSession } from "./account-actions.js";
import { formatTime } from "./helpers/format-time.js";
import type { loadSessions, OwnSession } from "./load-sessions.js";

export const SessionsCard = () => {
  const sessions = useLoaderData<typeof loadSessions>();
  const { submit, state, data } = useFetcher<typeof endSession>();
  const container = useRef<HTMLDivElement>(null);
  const isPending = state !== "idle";
  const result = isPending ? undefined : data;
  const isEnded = result === "ended";

  // The button that was pressed is gone, and the focus with it.
  useEffect(() => {
    if (isEnded) container.current?.focus();
  }, [isEnded]);

  const end = ({ id, isCurrent }: OwnSession) =>
    void submit(null, {
      method: "post",
      action: isCurrent
        ? PLATFORM_SIGN_OUT
        : `${PLATFORM_ACCOUNT}/sessions/${id}`,
    });

  return (
    <div
      ref={container}
      tabIndex={-1}
      className="flex flex-col gap-3 outline-none"
    >
      {isEnded && (
        <Notice tone="positive" title="The session was ended">
          Whoever used it has to sign in again.
        </Notice>
      )}
      {result instanceof ApiFailure && (
        <FailureNotice title="The session was not ended" failure={result} />
      )}
      <Card title="Where you are signed in">
        <p>
          End a session that you do not recognise, then change your password.
        </p>
        <DataTable
          label="Your sessions"
          rows={sessions}
          rowName={({ createdAt }) => `Signed in ${formatTime(createdAt)}`}
          emptyMessage="You have no sessions."
          columns={[
            {
              id: "createdAt",
              title: "Signed in",
              render: ({ createdAt }) => (
                <span className="whitespace-normal">
                  {formatTime(createdAt)}
                </span>
              ),
            },
            {
              id: "lastUsedAt",
              title: "Last used",
              render: ({ lastUsedAt, isCurrent }) =>
                isCurrent ? (
                  <StatusChip tone="positive">This session</StatusChip>
                ) : (
                  <span className="whitespace-normal">
                    {formatTime(lastUsedAt)}
                  </span>
                ),
            },
            {
              id: "end",
              title: "Action",
              render: (session) => (
                <Button isDisabled={isPending} onPress={() => end(session)}>
                  {session.isCurrent ? "Sign out" : "End"}
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
