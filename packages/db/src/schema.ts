import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const platformUsers = pgTable(
  "platform_users",
  {
    id: uuid().primaryKey(),
    name: text().notNull(),
    email: text().notNull(),
    status: text({ enum: ["invited", "active", "deactivated"] }).notNull(),
    role: text({ enum: ["platform-admin", "platform-staff"] }).notNull(),
    /** Missing until an invited user sets a password. */
    passwordHash: text("password_hash"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  ({ email, status, role, passwordHash }) => [
    uniqueIndex("platform_users_email_key").on(sql`lower(${email})`),
    check(
      "platform_users_status_check",
      sql`${status} IN ('invited', 'active', 'deactivated')`,
    ),
    check(
      "platform_users_role_check",
      sql`${role} IN ('platform-admin', 'platform-staff')`,
    ),
    // A plain password can never be stored by mistake.
    check(
      "platform_users_password_hash_check",
      sql`${passwordHash} LIKE '$argon2id$%'`,
    ),
    check(
      "platform_users_active_check",
      sql`${status} <> 'active' OR ${passwordHash} IS NOT NULL`,
    ),
  ],
);

/** At most one link per user and purpose, so that a newer one replaces it. */
export const platformOneTimeLinks = pgTable(
  "platform_one_time_links",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => platformUsers.id),
    purpose: text({
      enum: ["invitation", "email-verification", "password-reset"],
    }).notNull(),
    secretHash: text("secret_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  ({ userId, purpose, secretHash }) => [
    primaryKey({ columns: [userId, purpose] }),
    uniqueIndex("platform_one_time_links_secret_hash_key").on(secretHash),
    check(
      "platform_one_time_links_purpose_check",
      sql`${purpose} IN ('invitation', 'email-verification', 'password-reset')`,
    ),
    // A plain secret can never be stored by mistake.
    check(
      "platform_one_time_links_secret_hash_check",
      sql`${secretHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
);

const timeOf = (name: string) =>
  timestamp(name, { withTimezone: true }).notNull().defaultNow();

export const platformSessions = pgTable(
  "platform_sessions",
  {
    id: uuid().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => platformUsers.id),
    secretHash: text("secret_hash").notNull(),
    createdAt: timeOf("created_at"),
    lastUsedAt: timeOf("last_used_at"),
    secretStartedAt: timeOf("secret_started_at"),
    nextSecretHash: text("next_secret_hash"),
    nextSecretSalt: text("next_secret_salt"),
    oldSecretHashes: text("old_secret_hashes")
      .array()
      .notNull()
      .default(sql`'{}'`),
  },
  ({ secretHash, nextSecretHash, nextSecretSalt, oldSecretHashes }) => [
    // A plain secret can never be stored by mistake.
    check(
      "platform_sessions_secret_hash_check",
      sql`${secretHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      "platform_sessions_next_secret_hash_check",
      sql`${nextSecretHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      "platform_sessions_old_secret_hashes_check",
      sql`array_to_string(${oldSecretHashes}, ',', '') ~ '^([0-9a-f]{64}(,[0-9a-f]{64})*)?$'`,
    ),
    check(
      "platform_sessions_next_secret_check",
      sql`(${nextSecretHash} IS NULL) = (${nextSecretSalt} IS NULL)`,
    ),
  ],
);

/** Recent attempts to sign in, and the addresses that accounts signed in from. */
export const platformSignInAttempts = pgTable(
  "platform_sign_in_attempts",
  {
    subjectHash: text("subject_hash").primaryKey(),
    attempts: integer().notNull(),
    nextAttemptAt: timestamp("next_attempt_at", {
      withTimezone: true,
    }).notNull(),
    forgetAt: timestamp("forget_at", { withTimezone: true }).notNull(),
  },
  ({ subjectHash, forgetAt }) => [
    index("platform_sign_in_attempts_forget_at_index").on(forgetAt),
    // A plain email or network address can never be stored by mistake.
    check(
      "platform_sign_in_attempts_subject_hash_check",
      sql`${subjectHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
);
