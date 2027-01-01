import { isIPv4, isIPv6 } from "node:net";
import { readIpv6Network } from "./helpers/read-ipv6-network.js";
import { UNKNOWN_NETWORK_ADDRESS } from "./constants/network.js";

/** Where a request came from, as far as one person can be told from another. */
export class NetworkAddress {
  readonly #value: string;

  private constructor(value: string) {
    this.#value = value;
  }

  /** Callers whose address is not readable are treated as one caller. */
  static from(text: string): NetworkAddress {
    const address = text.replace(/^::ffff:(?=\d+\.)/i, "");
    if (isIPv4(address)) return new NetworkAddress(address);
    return new NetworkAddress(
      isIPv6(address) ? readIpv6Network(address) : UNKNOWN_NETWORK_ADDRESS,
    );
  }

  toString(): string {
    return this.#value;
  }
}
