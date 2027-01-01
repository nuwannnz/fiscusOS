import {
  type DatabasePool,
  platformSignInAttempts as table,
} from "@fiscus-os/db";
import { and, eq, gt, sql, TransactionRollbackError } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { SignInAttempts } from "../application/sign-in-attempts.js";
import {
  FORGET_ATTEMPTS_AFTER_SECONDS,
  FORGET_KNOWN_ADDRESS_AFTER_SECONDS,
  FREE_ATTEMPTS,
  LONGEST_WAIT_SECONDS,
} from "../domain/constants/sign-in-limits.js";
import type { EmailAddress } from "../domain/value-objects/email-address.js";
import type { NetworkAddress } from "../domain/value-objects/network-address.js";
import {
  FORGOTTEN_PER_ATTEMPT,
  LARGEST_EXPONENT,
} from "./constants/sign-in-attempts.js";
import { hashSubject } from "./helpers/hash-subject.js";

// Unlike now(), this moves on while a statement waits for another one's row.
const currentTime = sql`clock_timestamp()`;
const forgetAttemptsAt = sql`${currentTime} + ${FORGET_ATTEMPTS_AFTER_SECONDS} * interval '1 second'`;
const forgetKnownAddressAt = sql`${currentTime} + ${FORGET_KNOWN_ADDRESS_AFTER_SECONDS} * interval '1 second'`;

export class PostgresSignInAttempts implements SignInAttempts {
  private readonly database;

  /** Attempts for one purpose do not count for another. */
  constructor(
    pool: DatabasePool,
    private readonly purpose: "sign-in" | "password-reset" = "sign-in",
  ) {
    this.database = drizzle(pool);
  }

  async start(email: EmailAddress, address: NetworkAddress): Promise<boolean> {
    await this.forgetOld();
    const knownAddress = this.hash("knownAddress", email, address);
    const isKnown = await this.isRemembered(knownAddress);
    // Always the address first, so that two attempts cannot block each other.
    const subjects = [
      {
        subjectHash: this.hash("address", address),
        freeAttempts: FREE_ATTEMPTS.address,
      },
      isKnown
        ? {
            subjectHash: knownAddress,
            freeAttempts: FREE_ATTEMPTS.knownAddress,
          }
        : {
            subjectHash: this.hash("account", email),
            freeAttempts: FREE_ATTEMPTS.account,
          },
    ];
    try {
      await this.database.transaction(async (transaction) => {
        for (const { subjectHash, freeAttempts } of subjects) {
          const attempts = sql`CASE WHEN ${table.forgetAt} > ${currentTime}
            THEN ${table.attempts} + 1 ELSE 1 END`;
          const overLimit = sql`${attempts} - ${freeAttempts}::integer`;
          const wait = sql`CASE WHEN ${overLimit} < 0 THEN 0
            ELSE least(${LONGEST_WAIT_SECONDS}::integer, 2 ^ least(${overLimit}, ${LARGEST_EXPONENT}::integer))
            END * interval '1 second'`;
          const started = await transaction
            .insert(table)
            .values({
              subjectHash,
              attempts: 1,
              nextAttemptAt: currentTime,
              forgetAt: forgetAttemptsAt,
            })
            .onConflictDoUpdate({
              target: table.subjectHash,
              set: {
                attempts,
                nextAttemptAt: sql`${currentTime} + ${wait}`,
                // A known address is remembered for longer.
                forgetAt: sql`greatest(${table.forgetAt}, ${forgetAttemptsAt})`,
              },
              setWhere: sql`${table.nextAttemptAt} <= ${currentTime}`,
            })
            .returning({ attempts: table.attempts });
          if (started.length === 0) transaction.rollback();
        }
      });
      return true;
    } catch (error) {
      if (error instanceof TransactionRollbackError) return false;
      throw error;
    }
  }

  async succeed(email: EmailAddress, address: NetworkAddress): Promise<void> {
    await this.database.transaction(async (transaction) => {
      await transaction
        .update(table)
        .set({
          attempts: sql`greatest(${table.attempts} - 1, 0)`,
          nextAttemptAt: currentTime,
        })
        .where(eq(table.subjectHash, this.hash("address", address)));
      await transaction
        .delete(table)
        .where(eq(table.subjectHash, this.hash("account", email)));
      const known = {
        attempts: 0,
        nextAttemptAt: currentTime,
        forgetAt: forgetKnownAddressAt,
      };
      await transaction
        .insert(table)
        .values({
          subjectHash: this.hash("knownAddress", email, address),
          ...known,
        })
        .onConflictDoUpdate({ target: table.subjectHash, set: known });
    });
  }

  private hash(...subject: Parameters<typeof hashSubject>): string {
    // Hashes for signing in stay as they were before there were other purposes.
    return this.purpose === "sign-in"
      ? hashSubject(...subject)
      : hashSubject(...subject, this.purpose);
  }

  private async isRemembered(subjectHash: string): Promise<boolean> {
    const rows = await this.database
      .select({ attempts: table.attempts })
      .from(table)
      .where(
        and(
          eq(table.subjectHash, subjectHash),
          gt(table.forgetAt, currentTime),
        ),
      );
    return rows.length > 0;
  }

  // Anyone can add rows, by trying unknown email addresses.
  private async forgetOld(): Promise<void> {
    await this.database.execute(sql`
      DELETE FROM ${table} WHERE ${table.subjectHash} IN (
        SELECT ${table.subjectHash} FROM ${table}
        WHERE ${table.forgetAt} < ${currentTime}
        LIMIT ${FORGOTTEN_PER_ATTEMPT}
        FOR UPDATE SKIP LOCKED
      )`);
  }
}
