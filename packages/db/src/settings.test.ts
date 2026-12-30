import { describe, expect, it } from "vitest";
import { migrateSettings, readSettings, setupSettings } from "./settings.js";
import { VALID_SETTINGS } from "./test/constants/settings.js";

describe("database settings", () => {
  it.each([
    ["DATABASE_ADMIN_URL", undefined],
    ["DATABASE_ADMIN_URL", ""],
    ["DATABASE_ADMIN_URL", "secret, not a URL"],
    ["DATABASE_ADMIN_URL", "mysql://postgres:secret@localhost/postgres"],
    ["DATABASE_ADMIN_URL", "postgres://postgres@localhost/postgres"],
    ["DATABASE_ADMIN_URL", "postgres://:secret@localhost/postgres"],
    ["DATABASE_MIGRATION_URL", undefined],
    ["DATABASE_MIGRATION_URL", "postgres://fiscus_migration:%zz@db/fiscus_os"],
    ["DATABASE_MIGRATION_URL", "postgres://postgres:secret@db/fiscus_os"],
    ["DATABASE_MIGRATION_URL", "postgres://fiscus_migration:secret@db/other"],
    ["DATABASE_APPLICATION_URL", undefined],
    ["DATABASE_APPLICATION_URL", "postgres://postgres:secret@db/fiscus_os"],
    [
      "DATABASE_APPLICATION_URL",
      "postgres://fiscus_application:secret@db/other",
    ],
    ["DATABASE_PLATFORM_URL", undefined],
    ["DATABASE_PLATFORM_URL", "postgres://postgres:secret@db/fiscus_os"],
    ["DATABASE_PLATFORM_URL", "postgres://fiscus_platform:secret@db/other"],
  ])(
    "names each missing or invalid setting, without its value: %s %s",
    (name, value) => {
      const read = () =>
        readSettings(setupSettings, { ...VALID_SETTINGS, [name]: value });

      expect(read).toThrow(`- ${name}: `);
      expect(read).not.toThrow(/secret|%zz/);
    },
  );

  it("accepts valid settings", () => {
    expect(readSettings(setupSettings, VALID_SETTINGS)).toEqual(VALID_SETTINGS);
    expect(
      readSettings(migrateSettings, {
        DATABASE_MIGRATION_URL: VALID_SETTINGS.DATABASE_MIGRATION_URL,
      }),
    ).toEqual({
      DATABASE_MIGRATION_URL: VALID_SETTINGS.DATABASE_MIGRATION_URL,
    });
  });
});
