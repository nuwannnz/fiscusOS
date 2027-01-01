import type { APIRequestContext } from "@playwright/test";
import { INVITATION_LINK } from "../constants/invitation.js";
import { runCompose } from "./run-compose.js";

/** Reads the links emailed to this address, newest first, from the mail catcher. */
export const openMailbox = (request: APIRequestContext, email: string) => {
  const mail = `http://${runCompose("port", "mail", "8025").trim()}/api/v1`;

  const readLink = async ({ ID }: { ID: string }) => {
    const message = await request.get(`${mail}/message/${ID}`);
    const { Text }: { Text: string } = await message.json();
    return INVITATION_LINK.exec(Text)?.[0] ?? "";
  };

  return async (): Promise<string[]> => {
    const search = await request.get(`${mail}/search`, {
      params: { query: `to:"${email}"` },
    });
    const { messages }: { messages: { ID: string }[] } = await search.json();
    return Promise.all(messages.map(readLink));
  };
};
