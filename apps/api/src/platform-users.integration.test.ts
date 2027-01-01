import { createHash } from "node:crypto";
import { queryDatabase, startMigratedDatabase } from "@fiscus-os/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ADMIN, ADMIN_CREDENTIALS } from "./test/constants/platform-admin.js";
import {
  GRACE,
  NEW_PASSWORD,
  SECRET,
} from "./test/constants/platform-invitee.js";
import { assertError } from "./test/helpers/assert-error.js";
import { createAdmin } from "./test/helpers/admin-commands.js";
import { lengthenWaits } from "./test/helpers/lengthen-waits.js";
import { waitForEntries } from "./test/helpers/read-entries.js";
import { startHealthyApi } from "./test/helpers/start-healthy-api.js";

const CONFIRMED = { currentPassword: ADMIN.password };

describe("platform users", () => {
  let database: Awaited<ReturnType<typeof startMigratedDatabase>>;
  let api: Awaited<ReturnType<typeof startHealthyApi>>;
  let admin: string;

  const query = (sql: string) => queryDatabase(database.adminUrl, sql);

  const send = (method: string, path: string, body?: object, Cookie = admin) =>
    fetch(`${api.url}/v1/platform/${path}`, {
      method,
      headers: {
        ...(Cookie && { Cookie }),
        ...(body && { "Content-Type": "application/json" }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });

  const signIn = async (email: string, password: string) => {
    const response = await send("POST", "sessions", { email, password }, "");
    expect(response.status).toBe(204);
    return response.headers.getSetCookie()[0]?.split(";")[0] ?? "";
  };

  const listUsers = async () => {
    const response = await send("GET", "users");
    expect(response.status).toBe(200);
    return ((await response.json()) as { users: { id: string }[] }).users;
  };

  const invite = async (body = GRACE) => {
    const response = await send("POST", "users", { ...body, ...CONFIRMED });
    expect(response.status).toBe(200);
    const { id } = (await response.json()) as { id: string };
    // Only the email holds the secret, so it is replaced by a known one.
    await query(`UPDATE platform_one_time_links
      SET secret_hash = '${createHash("sha256").update(SECRET).digest("hex")}'
      WHERE user_id = '${id}'`);
    return id;
  };

  const accept = (password = NEW_PASSWORD, secret = SECRET) =>
    send("POST", "invitations/accept", { secret, password }, "");

  /** An active staff user, with their session. */
  const addGrace = async () => {
    const id = await invite();
    expect((await accept()).status).toBe(204);
    return { id, cookie: await signIn(GRACE.email, NEW_PASSWORD) };
  };

  beforeAll(async () => {
    database = await startMigratedDatabase();
  });

  afterAll(async () => {
    await database.stop();
  });

  beforeEach(async () => {
    await query(
      "TRUNCATE platform_users, platform_sessions, platform_sign_in_attempts, platform_one_time_links",
    );
    expect(createAdmin(database.platformUrl).status).toBe(0);
    api = await startHealthyApi(database);
    admin = await signIn(ADMIN.email, ADMIN.password);
  });

  it("lets an admin invite a user, who chooses a password and signs in", async () => {
    const { id, cookie } = await addGrace();

    expect(await listUsers()).toEqual([
      {
        id: expect.any(String),
        name: ADMIN.name,
        email: ADMIN.email,
        status: "active",
        role: "platform-admin",
      },
      { ...GRACE, id, status: "active" },
    ]);
    const session = await send("GET", "sessions/current", undefined, cookie);
    expect(await session.json()).toMatchObject({
      user: { id, role: "platform-staff" },
    });
    await assertError(await accept(), "link_not_valid");
  });

  it("saves the user and says so when the email cannot be sent, and resends", async () => {
    const response = await send("POST", "users", { ...GRACE, ...CONFIRMED });
    const { id, isSent } = (await response.json()) as {
      id: string;
      isSent: boolean;
    };
    expect(isSent).toBe(false);
    await waitForEntries(api.output, {
      level: "error",
      message: "Email was not sent",
    });
    const readHash = () =>
      query("SELECT secret_hash FROM platform_one_time_links");
    const before = await readHash();

    const resent = await send("POST", `users/${id}/invitation`, CONFIRMED);

    expect(await resent.json()).toEqual({ id, isSent: false });
    expect(await readHash()).not.toEqual(before);
    expect(api.output.stdout).not.toContain(GRACE.email);
  });

  it("refuses every route to staff and to strangers, and changes nothing", async () => {
    const { id, cookie } = await addGrace();
    const before = await listUsers();

    for (const [method, path, body] of [
      ["GET", "users"],
      [
        "POST",
        "users",
        { ...GRACE, email: "eve@example.com", currentPassword: NEW_PASSWORD },
      ],
      ["POST", `users/${id}/invitation`, { currentPassword: NEW_PASSWORD }],
      [
        "PUT",
        `users/${id}/role`,
        { role: "platform-admin", currentPassword: NEW_PASSWORD },
      ],
      ["POST", `users/${id}/deactivation`, { currentPassword: NEW_PASSWORD }],
    ] as const) {
      await assertError(await send(method, path, body, cookie), "forbidden");
      await assertError(await send(method, path, body, ""), "not_signed_in");
    }

    expect(await listUsers()).toEqual(before);
  });

  it("names every invalid field of an invitation, and an address in use", async () => {
    await assertError(
      await send("POST", "users", {
        ...GRACE,
        name: " ",
        email: "grace",
        currentPassword: "not checked before the fields",
      }),
      "invalid_request",
      ["body.name", "body.email"],
    );
    await assertError(
      await send("POST", "users", {
        ...GRACE,
        ...CONFIRMED,
        email: "ADA@example.com",
      }),
      "email_in_use",
    );
    expect(await listUsers()).toHaveLength(1);
  });

  it("sends no invitation without the admin's own password", async () => {
    const wrong = { currentPassword: NEW_PASSWORD };
    await assertError(
      await send("POST", "users", { ...GRACE, ...wrong }),
      "wrong_password",
    );
    expect(await listUsers()).toHaveLength(1);

    const id = await invite();
    await assertError(
      await send("POST", `users/${id}/invitation`, wrong),
      "wrong_password",
    );
    // The link sent before still works.
    expect((await accept()).status).toBe(204);
  });

  it("refuses a weak password and a wrong secret, and keeps the link", async () => {
    await invite();

    await assertError(await accept("short"), "invalid_request", [
      "body.password",
    ]);
    for (const secret of ["", "short", "t".repeat(43)]) {
      await assertError(await accept(NEW_PASSWORD, secret), "link_not_valid");
    }

    expect((await accept()).status).toBe(204);
  });

  it("applies a new role to the next request", async () => {
    const { id, cookie } = await addGrace();

    const response = await send("PUT", `users/${id}/role`, {
      role: "platform-admin",
      currentPassword: ADMIN.password,
    });

    expect(response.status).toBe(204);
    expect((await send("GET", "users", undefined, cookie)).status).toBe(200);
  });

  it("removes access at once when a user is deactivated", async () => {
    const { id, cookie } = await addGrace();
    const deactivate = () =>
      send("POST", `users/${id}/deactivation`, {
        currentPassword: ADMIN.password,
      });

    expect((await deactivate()).status).toBe(204);

    await assertError(
      await send("GET", "sessions/current", undefined, cookie),
      "not_signed_in",
    );
    const credentials = { email: GRACE.email, password: NEW_PASSWORD };
    await assertError(
      await send("POST", "sessions", credentials, ""),
      "sign_in_failed",
    );
    await assertError(await deactivate(), "user_changed");
    await assertError(
      await send("POST", `users/${id}/invitation`, CONFIRMED),
      "user_changed",
    );
  });

  it("needs the admin's own password, and slows down guesses", async () => {
    const { id } = await addGrace();
    const deactivate = (currentPassword: string) =>
      send("POST", `users/${id}/deactivation`, { currentPassword });

    for (let count = 0; count < 5; count += 1) {
      await assertError(await deactivate(NEW_PASSWORD), "wrong_password");
    }
    await lengthenWaits(database.adminUrl);
    await assertError(await deactivate(ADMIN.password), "too_many_attempts");
    // The same attempts count for signing in.
    await assertError(
      await send("POST", "sessions", ADMIN_CREDENTIALS, ""),
      "too_many_attempts",
    );

    expect(await listUsers()).toContainEqual(
      expect.objectContaining({ id, status: "active" }),
    );
  });

  it("protects the last active admin, and answers not_found for an unknown user", async () => {
    const [{ id } = { id: "" }] = await listUsers();
    const currentPassword = ADMIN.password;
    const change = { role: "platform-staff", currentPassword };

    await assertError(
      await send("PUT", `users/${id}/role`, change),
      "last_admin",
    );
    await assertError(
      await send("POST", `users/${id}/deactivation`, { currentPassword }),
      "last_admin",
    );
    for (const unknown of ["text", "00000000-0000-4000-8000-000000000000"]) {
      await assertError(
        await send("PUT", `users/${unknown}/role`, change),
        "not_found",
      );
    }
  });
});
