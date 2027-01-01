import { describe, expect, it } from "vitest";
import {
  SECRET_GRACE_MS,
  SECRET_ROTATION_MS,
  SESSION_IDLE_LIMIT_MS,
  SESSION_TOTAL_LIMIT_MS,
} from "./constants/session-limits.js";
import { presentSecret, type Session } from "./session.js";
import {
  SessionSecret,
  SessionSecretHash,
} from "./value-objects/session-secret.js";

const START = new Date("2027-01-01T08:00:00Z");

const after = (time: Date, duration: number) =>
  new Date(time.getTime() + duration);

const startSession = () => {
  const secret = SessionSecret.generate();
  const session: Session = {
    createdAt: START,
    lastUsedAt: START,
    secretStartedAt: START,
    secretHash: SessionSecretHash.of(secret),
    oldSecretHashes: [],
  };
  return { session, secret };
};

const accept = (session: Session, secret: SessionSecret, now: Date) => {
  const use = presentSecret(session, secret, now);
  if (use.outcome !== "accepted") throw new Error(`It was ${use.outcome}.`);
  return use;
};

/** Sends a new secret when it is due, and then uses it. */
const rotate = (session: Session, secret: SessionSecret, now: Date) => {
  const { session: offered, nextSecret } = accept(session, secret, now);
  if (!nextSecret) throw new Error("No new secret was due.");
  return {
    secret: nextSecret,
    session: accept(offered, nextSecret, now).session,
  };
};

describe("expiry", () => {
  it("ends a session after 2 hours without use", () => {
    const { session, secret } = startSession();
    const limit = after(START, SESSION_IDLE_LIMIT_MS);

    const used = accept(session, secret, after(limit, -1)).session;

    expect(SESSION_IDLE_LIMIT_MS).toBe(2 * 60 * 60 * 1000);
    expect(presentSecret(session, secret, limit).outcome).toBe("expired");
    expect(presentSecret(used, secret, limit).outcome).toBe("accepted");
  });

  it("ends a session 12 hours after sign-in, even when it is in use", () => {
    const { session, secret } = startSession();
    const limit = after(START, SESSION_TOTAL_LIMIT_MS);
    const inUse = { ...session, lastUsedAt: after(limit, -2) };

    expect(SESSION_TOTAL_LIMIT_MS).toBe(12 * 60 * 60 * 1000);
    expect(presentSecret(inUse, secret, after(limit, -1)).outcome).toBe(
      "accepted",
    );
    expect(presentSecret(inUse, secret, limit).outcome).toBe("expired");
  });
});

describe("rotation", () => {
  const due = after(START, SECRET_ROTATION_MS);

  it("sends a new secret after 10 minutes, and not before", () => {
    const { session, secret } = startSession();

    expect(SECRET_ROTATION_MS).toBe(10 * 60 * 1000);
    expect(accept(session, secret, after(due, -1)).nextSecret).toBeUndefined();
    expect(accept(session, secret, due).nextSecret).toBeDefined();
  });

  it("repeats the same new secret until it is used, however long that takes", () => {
    const { session, secret } = startSession();
    const first = accept(session, secret, due);

    const again = accept(first.session, secret, after(due, 3_600_000));

    expect(again.nextSecret?.reveal()).toBe(first.nextSecret?.reveal());
    expect(
      accept(again.session, first.nextSecret as SessionSecret, due).session
        .secretHash,
    ).toEqual(first.session.next?.hash);
  });

  it("gives every session and rotation its own secret", () => {
    const { session, secret } = startSession();

    const [first, other] = [
      rotate(session, secret, due),
      rotate(session, secret, due),
    ];
    const second = rotate(
      first.session,
      first.secret,
      after(due, SECRET_ROTATION_MS),
    );

    const secrets = [secret, first.secret, other.secret, second.secret];
    expect(new Set(secrets.map((value) => value.reveal())).size).toBe(4);
  });

  it("accepts the replaced secret for 60 seconds, without sending the new one", () => {
    const { session, secret } = startSession();
    const rotated = rotate(session, secret, due).session;
    const limit = after(due, SECRET_GRACE_MS);

    const use = accept(rotated, secret, after(limit, -1));

    expect(SECRET_GRACE_MS).toBe(60 * 1000);
    expect(use.nextSecret).toBeUndefined();
    expect(presentSecret(rotated, secret, limit).outcome).toBe("copied");
  });

  it("recognises every secret the session ever had", () => {
    const { session, secret } = startSession();
    const first = rotate(session, secret, due);
    const now = after(due, SECRET_ROTATION_MS);
    const second = rotate(first.session, first.secret, now).session;

    expect(accept(second, first.secret, now)).toBeDefined();
    expect(presentSecret(second, secret, now).outcome).toBe("copied");
  });

  it("refuses an unknown secret without ending the session", () => {
    const { session, secret } = startSession();
    const rotated = rotate(session, secret, due).session;

    const use = presentSecret(rotated, SessionSecret.generate(), due);

    expect(use.outcome).toBe("refused");
  });
});
