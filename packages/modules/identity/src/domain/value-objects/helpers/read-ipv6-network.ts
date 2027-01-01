import { IPV6_GROUPS, IPV6_NETWORK_GROUPS } from "../constants/network.js";

/** The first 64 bits of a valid IPv6 address, written in one way. */
export const readIpv6Network = (address: string): string => {
  const [withoutZone = ""] = address.split("%");
  // URL writes every form of an address in the same way.
  const { hostname } = new URL(`http://[${withoutZone}]`);
  const [start = [], end = []] = hostname
    .slice(1, -1)
    .split("::")
    .map((part) => part.split(":").filter(Boolean));
  const omitted = IPV6_GROUPS - start.length - end.length;
  const groups = [...start, ...Array<string>(omitted).fill("0"), ...end];
  return groups.slice(0, IPV6_NETWORK_GROUPS).join(":");
};
