import { describe, expect, it, vi } from "vitest";
import type { Session } from "../domain/session.js";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import { PlatformUserId } from "../domain/value-objects/platform-user-id.js";
import { PlatformUserName } from "../domain/value-objects/platform-user-name.js";
import { RotationSalt } from "../domain/value-objects/rotation-salt.js";
import { SessionId } from "../domain/value-objects/session-id.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "../domain/value-objects/session-secret.js";
import { FindPlatformSession, SessionToken } from "./find-platform-session.js";
import type { PlatformSessions, SessionUser } from "./platform-sessions.js";

const TOKEN = SessionToken.of(SessionId.generate(), SessionSecret.generate());

const NOW = new Date("2027-01-01T08:00:00Z");
const LONG_AGO = new Date("2027-01-01T07:00:00Z");

const USER: SessionUser = {
  id: PlatformUserId.generate(),
  name: PlatformUserName.from("Ada"),
  email: EmailAddress.from("ada@example.com"),
  status: "active",
  role: "platform-staff",
};

const SESSION: Session = {
  createdAt: NOW,
  lastUsedAt: NOW,
  secretStartedAt: NOW,
  secretHash: SessionSecretHash.of(TOKEN.secret),
  oldSecretHashes: [],
};

const find = async (session: Session | undefined, user = USER) => {
  const use = vi.fn<PlatformSessions["use"]>(
    async (_id, decide) => session && { user, use: decide(session, NOW) },
  );
  const sessions = { use, add: vi.fn(), list: vi.fn(), end: vi.fn() };
  const found = await new FindPlatformSession(sessions).execute(TOKEN);
  return { found, use };
};

describe("FindPlatformSession", () => {
  it("finds the user and permissions by the session's ID and secret", async () => {
    const { found, use } = await find(SESSION);

    expect(found).toEqual({
      id: TOKEN.id,
      user: USER,
      permissions: new Set(["own-platform-account.manage"]),
    });
    expect(use.mock.lastCall?.[0]).toBe(TOKEN.id);
  });

  it("returns the next token when a new secret is due", async () => {
    const next = {
      salt: RotationSalt.generate(),
      hash: SessionSecretHash.of(SessionSecret.generate()),
    };

    const { found } = await find({
      ...SESSION,
      secretStartedAt: LONG_AGO,
      next,
    });

    expect(found).toMatchObject({ user: USER });
    expect((found as { nextToken: SessionToken }).nextToken.reveal()).toBe(
      `${TOKEN.id}.${TOKEN.secret.next(next.salt).reveal()}`,
    );
  });

  it("says whose session was copied", async () => {
    const copied = {
      ...SESSION,
      secretHash: SessionSecretHash.of(SessionSecret.generate()),
      secretStartedAt: LONG_AGO,
      oldSecretHashes: [SESSION.secretHash],
    };

    expect((await find(copied)).found).toEqual({ copiedFrom: USER.id });
  });

  it.each([
    ["an unknown session", undefined, USER],
    [
      "an unknown secret",
      {
        ...SESSION,
        secretHash: SessionSecretHash.of(SessionSecret.generate()),
      },
      USER,
    ],
    [
      "an expired session",
      { ...SESSION, lastUsedAt: new Date("2027-01-01T06:00:00Z") },
      USER,
    ],
    [
      "a deactivated user",
      SESSION,
      { ...USER, status: "deactivated" } as const,
    ],
  ])("finds nothing for %s", async (_name, session, user) => {
    expect((await find(session, user)).found).toBeUndefined();
  });
});
