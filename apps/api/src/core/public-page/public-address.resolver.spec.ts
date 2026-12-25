import { isPublicAddress, PublicAddressResolver } from './public-address.resolver';
import { describe, expect, it } from 'bun:test';

describe('isPublicAddress', () => {
  it.each(['8.8.8.8', '172.15.0.1', '172.32.0.1', '100.63.255.255', '2a00:1450:4007:80e::2004', '2606:4700::1111'])(
    'should accept %s',
    address => {
      expect(isPublicAddress(address)).toBe(true);
    },
  );

  it.each([
    '0.0.0.0',
    '10.0.0.1',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.17.0.1',
    '192.168.1.1',
    '224.0.0.1',
    '255.255.255.255',
    '::',
    '::1',
    '::ffff:127.0.0.1',
    '64:ff9b::7f00:1',
    'fd7a:115c:a1e0::1',
    'fe80::1',
    '2002:7f00:1::1',
    '2001:db8::1',
  ])('should refuse %s', address => {
    expect(isPublicAddress(address)).toBe(false);
  });
});

describe('PublicAddressResolver', () => {
  const resolver = new PublicAddressResolver();

  // Literal addresses: no DNS query in the tests
  it.each([
    ['http://8.8.8.8/page', '8.8.8.8'],
    ['https://8.8.8.8:443/', '8.8.8.8'],
    ['https://[2606:4700::1111]/', '2606:4700::1111'],
  ])('should give the address of %s', async (url, address) => {
    expect(await resolver.resolve(new URL(url))).toBe(address);
  });

  it.each(['file:///etc/hostname', 'ftp://8.8.8.8/', 'data:text/html,hello', 'blob:https://8.8.8.8/1'])(
    'should refuse the protocol of %s',
    async url => {
      await expect(resolver.resolve(new URL(url))).rejects.toThrow('Protocol not allowed');
    },
  );

  it('should refuse a port other than the default one', async () => {
    await expect(resolver.resolve(new URL('http://8.8.8.8:6379/'))).rejects.toThrow('Port not allowed');
  });

  it.each([
    'http://localhost/',
    'http://127.0.0.1/',
    'http://2130706433/',
    'http://0x7f.1/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://10.0.0.1/',
  ])('should refuse %s, which is not on the public Internet', async url => {
    await expect(resolver.resolve(new URL(url))).rejects.toThrow('Host not allowed');
  });
});
