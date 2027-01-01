import { expect, it, vi } from "vitest";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { FindPlatformSession, SessionToken } from "./find-platform-session.js";
import type { SessionUser } from "./platform-sessions.js";

const TOKEN = SessionToken.of(SessionId.generate(), SessionSecret.generate());

const USER: SessionUser = {
  id: PlatformUserId.generate(),
  name: PlatformUserName.from("Ada"),
  status: "active",
  role: "platform-staff",
};

const find = async (user: SessionUser | undefined) => {
  const findUser = vi.fn(async () => user);
  const sessions = { findUser, add: vi.fn(), end: vi.fn() };
  const session = await new FindPlatformSession(sessions).execute(TOKEN);
  return { session, findUser };
};

it("finds the user and permissions by the session's ID and the hash of its secret", async () => {
  const { session, findUser } = await find(USER);

  expect(session).toEqual({
    id: TOKEN.id,
    user: USER,
    permissions: new Set(["own-platform-account.manage"]),
  });
  const [id, hash] = findUser.mock.lastCall as unknown as [
    SessionId,
    SessionSecretHash,
  ];
  expect(id).toBe(TOKEN.id);
  expect(hash.reveal()).toBe(SessionSecretHash.of(TOKEN.secret).reveal());
});

it.each([
  ["an unknown session", undefined],
  ["a deactivated user", { ...USER, status: "deactivated" } as const],
])("finds nothing for %s", async (_name, user) => {
  expect((await find(user)).session).toBeUndefined();
});
