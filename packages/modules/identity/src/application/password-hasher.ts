import type {
  NewPassword,
  Password,
} from "../domain/value-objects/password.js";
import type { PasswordHash } from "../domain/value-objects/password-hash.js";

export interface PasswordHasher {
  hash(password: NewPassword): Promise<PasswordHash>;
  /** Without a hash it takes as long and returns false, to hide that nobody was found. */
  verify(password: Password, hash: PasswordHash | undefined): Promise<boolean>;
}
