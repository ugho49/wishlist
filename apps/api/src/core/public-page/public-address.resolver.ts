import { lookup } from 'node:dns/promises';
import { BlockList, isIPv6 } from 'node:net';
import { Injectable } from '@znight/core';

/** IPv4 ranges that are not public addresses (IANA special-purpose registry, multicast, reserved). */
const RESERVED_IPV4_RANGES: [network: string, prefix: number][] = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

/** IPv6 is the other way round: only 2000::/3 is public, but for these ranges inside it. */
const PUBLIC_IPV6_RANGE: [network: string, prefix: number] = ['2000::', 3];
const RESERVED_IPV6_RANGES: [network: string, prefix: number][] = [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
];

const reservedIpv4 = new BlockList();
for (const [network, prefix] of RESERVED_IPV4_RANGES) reservedIpv4.addSubnet(network, prefix, 'ipv4');

const publicIpv6 = new BlockList();
publicIpv6.addSubnet(...PUBLIC_IPV6_RANGE, 'ipv6');

const reservedIpv6 = new BlockList();
for (const [network, prefix] of RESERVED_IPV6_RANGES) reservedIpv6.addSubnet(network, prefix, 'ipv6');

export function isPublicAddress(address: string): boolean {
  if (isIPv6(address)) return publicIpv6.check(address, 'ipv6') && !reservedIpv6.check(address, 'ipv6');
  return !reservedIpv4.check(address, 'ipv4');
}

/** Finds the address of a web page given by a user, and refuses whatever is not on the public Internet. */
@Injectable()
export class PublicAddressResolver {
  /**
   * The address to connect to. The caller must connect to this very address: resolving the name again
   * could give another one.
   */
  async resolve(url: URL): Promise<string> {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error(`Protocol not allowed: ${url.protocol}`);
    }

    // The URL parser leaves the default port of the protocol out
    if (url.port !== '') {
      throw new Error(`Port not allowed: ${url.port}`);
    }

    const hostname = url.hostname.replace(/^\[|\]$/g, '');
    const addresses = (await lookup(hostname, { all: true })).map(({ address }) => address);

    if (addresses.length === 0 || !addresses.every(isPublicAddress)) {
      throw new Error(`Host not allowed: ${hostname}`);
    }

    return addresses.find(address => !isIPv6(address)) ?? addresses[0]!;
  }
}
