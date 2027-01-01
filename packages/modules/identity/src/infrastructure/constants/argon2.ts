// The OWASP minimum for Argon2id. Memory is in KiB.
export const ARGON2_COST = { memory: 19_456, passes: 2, parallelism: 1 };

export const SALT_BYTES = 16;

export const TAG_BYTES = 32;

export const ARGON2_HASH_FORMAT =
  /^\$argon2id\$v=19\$m=(?<memory>\d+),t=(?<passes>\d+),p=(?<parallelism>\d+)\$(?<salt>[A-Za-z\d+/]+)\$(?<tag>[A-Za-z\d+/]+)$/;
