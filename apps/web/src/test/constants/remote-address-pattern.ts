// Absolute web addresses, and protocol-relative ones where an address can start.
export const REMOTE_ADDRESS_PATTERN =
  /(?:(?:https?|wss?):\/\/|(?<=["'`(=,;]\s*)\/\/(?=[\w-]+\.))[^\s"'`()<>\\]*/gi;
