/** Attempts before each further one has to wait. The wait doubles each time. */
export const FREE_ATTEMPTS = {
  account: 5,
  // An account at an address where it signed in before. Counted apart, so that
  // attempts from elsewhere cannot keep its user out.
  knownAddress: 5,
  // Several people can share one address, such as an office.
  address: 20,
} as const;

// The message of too_many_attempts promises this.
export const LONGEST_WAIT_SECONDS = 60;

export const FORGET_ATTEMPTS_AFTER_SECONDS = 60 * 60;

export const FORGET_KNOWN_ADDRESS_AFTER_SECONDS = 30 * 24 * 60 * 60;
