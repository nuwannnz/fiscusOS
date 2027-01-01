import { Button, Card, StatusChip } from "@fiscus-os/ui";
import { useLoaderData, useRevalidator } from "react-router";
import { Page } from "../../shell/page.js";
import { AVAILABILITY } from "./constants/system-status.js";
import type { loadSystemStatus } from "./load-system-status.js";

export const SystemStatusPage = () => {
  const status = useLoaderData<typeof loadSystemStatus>();
  const { revalidate, state } = useRevalidator();
  const parts = [
    { name: "API", ...AVAILABILITY[status.api] },
    { name: "Database", ...AVAILABILITY[status.database] },
  ];
  const isWorking = parts.every(({ tone }) => tone === "positive");
  return (
    <Page title="System status">
      <Card
        title="fiscusOS services"
        action={
          <Button
            isPending={state === "loading"}
            onPress={() => void revalidate()}
          >
            Check again
          </Button>
        }
      >
        <div role="status" className="flex flex-col gap-2.5">
          <p>
            {isWorking
              ? "Everything is working."
              : "Something is not working. Check your connection, or try again in a few minutes."}
          </p>
          <dl className="flex flex-col gap-2">
            {parts.map(({ name, word, tone }) => (
              <div key={name} className="flex items-center justify-between">
                <dt className="font-medium">{name}</dt>
                <dd>
                  <StatusChip tone={tone}>{word}</StatusChip>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>
    </Page>
  );
};
