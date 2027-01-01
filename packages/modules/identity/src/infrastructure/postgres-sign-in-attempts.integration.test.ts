import { connectAsPlatform, type DatabasePool } from "@fiscus-os/db";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  FREE_ATTEMPTS,
  LONGEST_WAIT_SECONDS,
} from "../domain/constants/sign-in-limits.js";
import { EmailAddress } from "../domain/value-objects/email-address.js";
import { NetworkAddress } from "../domain/value-objects/network-address.js";
import { PostgresSignInAttempts } from "./postgres-sign-in-attempts.js";

const ADA = EmailAddress.from("ada@example.com");
const HOME = NetworkAddress.from("192.0.2.1");

const numbers = (count: number) =>
  Array.from({ length: count }, (_value, index) => index);
const otherEmail = (index: number) =>
  EmailAddress.from(`user-${index}@example.com`);
const otherAddress = (index: number) =>
  NetworkAddress.from(`198.51.100.${index}`);

describe("sign-in attempts in Postgres", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let pool: DatabasePool;
  let attempts: PostgresSignInAttempts;

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  const passTime = (seconds: number) =>
    query(`UPDATE platform_sign_in_attempts SET
      next_attempt_at = next_attempt_at - interval '${seconds} seconds',
      forget_at = forget_at - interval '${seconds} seconds'`);

  beforeAll(async () => {
    database = await startMigratedDatabase();
    pool = await connectAsPlatform(database.platformUrl);
    attempts = new PostgresSignInAttempts(pool);
  });

  afterAll(async () => {
    await pool.end();
    await database.stop();
  });

  beforeEach(async () => {
    await query("TRUNCATE platform_sign_in_attempts");
  });

  const useFreeAttemptsOfAda = async () => {
    for (const index of numbers(FREE_ATTEMPTS.account)) {
      expect(await attempts.start(ADA, otherAddress(index))).toBe(true);
    }
  };

  it("counts requests for a password reset apart from signing in", async () => {
    const requests = new PostgresSignInAttempts(pool, "password-reset");
    await useFreeAttemptsOfAda();
    expect(await attempts.start(ADA, HOME)).toBe(false);

    for (const index of numbers(FREE_ATTEMPTS.account)) {
      expect(await requests.start(ADA, otherAddress(index))).toBe(true);
    }

    expect(await requests.start(ADA, HOME)).toBe(false);
  });

  it("makes an account wait from any address, and no other account", async () => {
    await useFreeAttemptsOfAda();

    expect(await attempts.start(ADA, HOME)).toBe(false);
    expect(await attempts.start(otherEmail(1), HOME)).toBe(true);
  });

  it("makes an address wait for any account, and no other address", async () => {
    for (const index of numbers(FREE_ATTEMPTS.address)) {
      expect(await attempts.start(otherEmail(index), HOME)).toBe(true);
    }

    expect(await attempts.start(ADA, HOME)).toBe(false);
    expect(await attempts.start(ADA, otherAddress(1))).toBe(true);
  });

  it("doubles the wait each time, up to a minute, and never locks the account", async () => {
    await useFreeAttemptsOfAda();

    for (const wait of [1, 2, 4, 8, 16, 32, 60, 60]) {
      await passTime(wait - 0.9);
      expect(await attempts.start(ADA, HOME)).toBe(false);
      await passTime(0.9);
      expect(await attempts.start(ADA, otherAddress(wait))).toBe(true);
    }
    expect(LONGEST_WAIT_SECONDS).toBe(60);
  });

  it("does not count an attempt that came too soon", async () => {
    await useFreeAttemptsOfAda();
    const before = await query("SELECT * FROM platform_sign_in_attempts");

    await attempts.start(ADA, HOME);

    expect(await query("SELECT * FROM platform_sign_in_attempts")).toEqual(
      before,
    );
  });

  it("does not let parallel attempts pass together", async () => {
    const started = await Promise.all(
      numbers(30).map((index) => attempts.start(ADA, otherAddress(index))),
    );

    expect(started.filter(Boolean)).toHaveLength(FREE_ATTEMPTS.account);
  });

  it("forgets the account's attempts and this one of the address on success", async () => {
    await Promise.all(
      numbers(FREE_ATTEMPTS.account).map(() => attempts.start(ADA, HOME)),
    );

    await attempts.succeed(ADA, HOME);

    expect(
      await query(
        "SELECT attempts FROM platform_sign_in_attempts ORDER BY attempts",
      ),
    ).toEqual([{ attempts: 0 }, { attempts: FREE_ATTEMPTS.account - 1 }]);
    expect(await attempts.start(ADA, HOME)).toBe(true);
  });

  it("lets a user in from an address they used before, while others try their account", async () => {
    await attempts.start(ADA, HOME);
    await attempts.succeed(ADA, HOME);
    await useFreeAttemptsOfAda();

    expect(await attempts.start(ADA, otherAddress(50))).toBe(false);
    expect(await attempts.start(ADA, HOME)).toBe(true);
  });

  it("makes an account wait at a known address too, and forgets it after 30 days", async () => {
    await attempts.start(ADA, HOME);
    await attempts.succeed(ADA, HOME);
    for (let count = 0; count < FREE_ATTEMPTS.knownAddress; count += 1) {
      expect(await attempts.start(ADA, HOME)).toBe(true);
    }
    expect(await attempts.start(ADA, HOME)).toBe(false);

    await passTime(30 * 24 * 60 * 60 + 1);
    await useFreeAttemptsOfAda();

    expect(await attempts.start(ADA, HOME)).toBe(false);
  });

  it("starts again, and removes old rows, after an hour without attempts", async () => {
    await useFreeAttemptsOfAda();
    await passTime(60 * 60 + 1);

    expect(await attempts.start(ADA, HOME)).toBe(true);

    expect(
      await query("SELECT attempts FROM platform_sign_in_attempts"),
    ).toEqual([{ attempts: 1 }, { attempts: 1 }]);
  });
});
