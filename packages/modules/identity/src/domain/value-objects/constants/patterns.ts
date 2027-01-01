export const EMAIL_PATTERN = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+$/u;

export const CONTROL_CHARACTER = /\p{Cc}/u;

export const PASSWORD_HASH_PATTERN = /^\$argon2id\$/;

// 32 random bytes as base64url.
export const SESSION_SECRET_PATTERN = /^[\w-]{43}$/;

export const SESSION_SECRET_HASH_PATTERN = /^[\da-f]{64}$/;

export const UUID_PATTERN = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
