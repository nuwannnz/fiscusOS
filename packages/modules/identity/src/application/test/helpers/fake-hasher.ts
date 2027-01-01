import { PasswordHash } from "../../../domain/value-objects/password-hash.js";
import type { PasswordHasher } from "../../password-hasher.js";

export const fakeHasher: PasswordHasher = {
  hash: async (password) => PasswordHash.from(`$argon2id$${password.reveal()}`),
  verify: async (password, hash) =>
    hash?.reveal() === `$argon2id$${password.reveal()}`,
};
