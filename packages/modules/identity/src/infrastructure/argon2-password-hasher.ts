import { argon2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { PasswordHasher } from "../application/password-hasher.js";
import type {
  NewPassword,
  Password,
} from "../domain/value-objects/password.js";
import { PasswordHash } from "../domain/value-objects/password-hash.js";
import { ARGON2_COST, SALT_BYTES, TAG_BYTES } from "./constants/argon2.js";
import { formatHash, parseHash } from "./helpers/argon2-hash.js";

const derive = promisify(argon2);

const calculateTag = (
  password: Password,
  salt: Buffer,
  cost: typeof ARGON2_COST,
  tagLength: number,
): Promise<Buffer> =>
  derive("argon2id", {
    message: password.reveal(),
    nonce: salt,
    tagLength,
    ...cost,
  });

export class Argon2PasswordHasher implements PasswordHasher {
  async hash(password: NewPassword): Promise<PasswordHash> {
    const salt = randomBytes(SALT_BYTES);
    const tag = await calculateTag(password, salt, ARGON2_COST, TAG_BYTES);
    return PasswordHash.from(formatHash({ cost: ARGON2_COST, salt, tag }));
  }

  async verify(
    password: Password,
    hash: PasswordHash | undefined,
  ): Promise<boolean> {
    if (!hash) {
      await calculateTag(
        password,
        randomBytes(SALT_BYTES),
        ARGON2_COST,
        TAG_BYTES,
      );
      return false;
    }
    const { cost, salt, tag } = parseHash(hash.reveal());
    const actual = await calculateTag(password, salt, cost, tag.length);
    return timingSafeEqual(actual, tag);
  }
}
