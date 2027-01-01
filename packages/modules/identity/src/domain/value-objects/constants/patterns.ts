export const EMAIL_PATTERN = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+$/u;

export const CONTROL_CHARACTER = /\p{Cc}/u;

export const PASSWORD_HASH_PATTERN = /^\$argon2id\$/;

export const UUID_PATTERN = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
