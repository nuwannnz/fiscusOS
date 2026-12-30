import { NON_LOADING_ADDRESSES } from "../constants/non-loading-addresses.js";
import { REMOTE_ADDRESS_PATTERN } from "../constants/remote-address-pattern.js";

export function findRemoteAddresses(text: string): string[] {
  return (text.match(REMOTE_ADDRESS_PATTERN) ?? []).filter(
    (address) => !NON_LOADING_ADDRESSES.has(address),
  );
}
