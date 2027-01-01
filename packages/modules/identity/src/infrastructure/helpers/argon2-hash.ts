import { ARGON2_HASH_FORMAT, type ARGON2_COST } from "../constants/argon2.js";

interface Argon2Hash {
  cost: typeof ARGON2_COST;
  salt: Buffer;
  tag: Buffer;
}

const encode = (bytes: Buffer): string =>
  bytes.toString("base64").replaceAll("=", "");

/** The standard text form, which keeps the cost that each hash was made with. */
export const formatHash = ({ cost, salt, tag }: Argon2Hash): string => {
  const { memory, passes, parallelism } = cost;
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${encode(salt)}$${encode(tag)}`;
};

export const parseHash = (text: string): Argon2Hash => {
  const parts = ARGON2_HASH_FORMAT.exec(text)?.groups;
  if (!parts?.salt || !parts.tag) {
    throw new Error("A stored password hash cannot be read.");
  }
  return {
    cost: {
      memory: Number(parts.memory),
      passes: Number(parts.passes),
      parallelism: Number(parts.parallelism),
    },
    salt: Buffer.from(parts.salt, "base64"),
    tag: Buffer.from(parts.tag, "base64"),
  };
};
