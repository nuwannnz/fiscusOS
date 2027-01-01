import { defineRoute } from "@fiscus-os/contracts";
import { Button, TextField } from "@fiscus-os/ui";
import { useState } from "react";
import { useFetcher, type ActionFunctionArgs } from "react-router";
import { z } from "zod";
import { ApiFailure } from "../../../api/api-failure.js";
import { FailureNotice } from "../../../shell/failure-notice.js";
import { Page } from "../../../shell/page.js";
import { callForPageUser } from "../call-for-page-user.js";

const addNoteRoute = defineRoute({
  method: "POST",
  path: "/v1/notes",
  access: { permission: "notes.manage" },
  body: z.strictObject({ text: z.string() }),
});

export const addNote = async ({ request }: ActionFunctionArgs) => {
  const text = String((await request.formData()).get("text"));
  try {
    await callForPageUser(addNoteRoute, { body: { text } });
    return "saved" as const;
  } catch (error) {
    if (error instanceof ApiFailure) return error;
    throw error;
  }
};

/** Written as any form on a platform page would be. */
export const SampleFormPage = () => {
  const { submit, state, data } = useFetcher<typeof addNote>();
  const [text, setText] = useState("");
  return (
    <Page title="Add a note">
      {data === "saved" && <p>The note was added.</p>}
      {data instanceof ApiFailure && (
        <FailureNotice title="The note was not added" failure={data} />
      )}
      <TextField label="Text" value={text} onChange={setText} />
      <Button
        isPending={state !== "idle"}
        onPress={() => void submit({ text }, { method: "post" })}
      >
        Add note
      </Button>
    </Page>
  );
};
