import { describe, expect, it } from "vitest";
import { changeRole, deactivate } from "./change-platform-user.js";
import type { PlatformUser } from "./platform-user.js";
import { EmailAddress } from "./value-objects/email-address.js";
import { PlatformUserId } from "./value-objects/platform-user-id.js";
import { PlatformUserName } from "./value-objects/platform-user-name.js";

const ADMIN: PlatformUser = {
  id: PlatformUserId.generate(),
  name: PlatformUserName.from("Ada"),
  email: EmailAddress.from("ada@example.com"),
  status: "active",
  role: "platform-admin",
};
const STAFF: PlatformUser = { ...ADMIN, role: "platform-staff" };

describe("the last active admin", () => {
  it("cannot be deactivated or lose the role", () => {
    expect(deactivate(ADMIN, false)).toBe("last_admin");
    expect(changeRole(ADMIN, "platform-staff", false)).toBe("last_admin");
  });

  it("can keep the role", () => {
    expect(changeRole(ADMIN, "platform-admin", false)).toEqual(ADMIN);
  });
});

describe("any other user", () => {
  it.each([
    ["an admin beside another one", ADMIN, true],
    ["staff", STAFF, false],
    ["an invited admin", { ...ADMIN, status: "invited" } as const, false],
  ])("can be changed: %s", (_name, user, hasOtherAdmin) => {
    expect(deactivate(user, hasOtherAdmin)).toEqual({
      ...user,
      status: "deactivated",
    });
    expect(changeRole(user, "platform-staff", hasOtherAdmin)).toEqual({
      ...user,
      role: "platform-staff",
    });
  });

  it("cannot be changed once deactivated", () => {
    const user = { ...STAFF, status: "deactivated" } as const;

    expect(deactivate(user, true)).toBe("changed");
    expect(changeRole(user, "platform-admin", true)).toBe("changed");
  });
});
