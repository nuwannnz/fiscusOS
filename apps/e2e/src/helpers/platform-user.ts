import { randomUUID } from "node:crypto";
import { PLATFORM_PASSWORD_HASH } from "../constants/platform-user.js";
import { runCompose } from "./run-compose.js";

const runSql = (sql: string) =>
  runCompose(
    ...["exec", "--no-TTY", "postgres", "psql", "--username=postgres"],
    ...["--dbname=fiscus_os", "--set=ON_ERROR_STOP=1", `--command=${sql}`],
  );

/** Removes a user with everything that belongs to them. */
export const removePlatformUser = (email: string) => {
  const user = `(SELECT id FROM platform_users WHERE email = '${email}')`;
  runSql(`DELETE FROM platform_sessions WHERE user_id IN ${user};
    DELETE FROM platform_one_time_links WHERE user_id IN ${user};
    DELETE FROM platform_users WHERE email = '${email}'`);
};

/**
 * Adds a staff user of its own, so that a developer's admin stays as it is.
 * The command that creates an admin refuses when there is one.
 */
export const addPlatformUser = (
  role: "platform-admin" | "platform-staff" = "platform-staff",
) => {
  const id = randomUUID();
  const email = `${id}@example.com`;
  // Attempts of earlier runs would make this one wait.
  runSql(`DELETE FROM platform_sign_in_attempts;
    INSERT INTO platform_users (id, name, email, status, role, password_hash)
    VALUES ('${id}', 'Ada Lovelace', '${email}', 'active', '${role}', '${PLATFORM_PASSWORD_HASH}')`);
  const remove = () => removePlatformUser(email);
  const passTime = (minutes: number) =>
    runSql(`UPDATE platform_sessions SET
      last_used_at = last_used_at - interval '${minutes} minutes',
      secret_started_at = secret_started_at - interval '${minutes} minutes'
      WHERE user_id = '${id}'`);
  return { email, passTime, remove };
};
