import { expect, it } from "vitest";
import { NetworkAddress } from "./network-address.js";

it.each([
  ["an IPv4 address", "192.0.2.7", "192.0.2.7"],
  ["an IPv4 address in IPv6 form", "::ffff:192.0.2.7", "192.0.2.7"],
  ["the network of an IPv6 address", "2001:db8:a:b:1:2:3:4", "2001:db8:a:b"],
  ["a shortened IPv6 address", "2001:0DB8::1", "2001:db8:0:0"],
  ["an IPv6 address with a zone", "fe80::1%eth0", "fe80:0:0:0"],
  ["the local IPv6 address", "::1", "0:0:0:0"],
  ["no address", "", "unknown"],
  ["text that is no address", "proxy.internal", "unknown"],
])("reads %s", (_name, text, expected) => {
  expect(NetworkAddress.from(text).toString()).toBe(expected);
});
