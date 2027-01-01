import { expect, it, vi } from "vitest";
import {
  CreateFirstAdmin,
  EmailAddress,
  NewPassword,
  PlatformUserName,
} from "./create-first-admin.js";
import { fakeHasher } from "./test/helpers/fake-hasher.js";

it.each([true, false])(
  "adds an active platform admin, and reports whether it was added: %s",
  async (isAdded) => {
    const addFirstAdmin = vi.fn().mockResolvedValue(isAdded);
    const createFirstAdmin = new CreateFirstAdmin(
      { addFirstAdmin, findCredentials: vi.fn() },
      fakeHasher,
    );
    const name = PlatformUserName.from("Ada");
    const email = EmailAddress.from("ada@example.com");
    const password = NewPassword.from("correct horse battery");

    expect(await createFirstAdmin.execute({ name, email, password })).toBe(
      isAdded,
    );

    expect(addFirstAdmin).toHaveBeenCalledOnce();
    const [admin, hash] = addFirstAdmin.mock.calls[0] ?? [];
    expect(admin).toMatchObject({ status: "active", role: "platform-admin" });
    expect(admin.name).toBe(name);
    expect(admin.email).toBe(email);
    expect(hash.reveal()).toBe("$argon2id$correct horse battery");
  },
);
