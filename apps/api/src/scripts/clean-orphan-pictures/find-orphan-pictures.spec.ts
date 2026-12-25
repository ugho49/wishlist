import { findOrphanPictures, type StoredFile } from './find-orphan-pictures';
import { describe, expect, it } from 'bun:test';

const USER = '11111111-1111-4111-8111-111111111111';
const DELETED_USER = '22222222-2222-4222-8222-222222222222';
const LIST = '33333333-3333-4333-8333-333333333333';
const DELETED_LIST = '44444444-4444-4444-8444-444444444444';
const PICTURE = '55555555-5555-4555-8555-555555555555';

const NOW = new Date('2026-12-25T12:00:00Z');
const BUCKET_URL = 'https://storage.googleapis.com/wishlist.appspot.com';

const fileOf = (name: string, updatedAt = new Date('2026-01-01T00:00:00Z')): StoredFile => ({
  name,
  sizeInBytes: 1000,
  updatedAt,
});

const find = (names: (string | StoredFile)[], pictureUrls: string[] = []) => {
  const report = findOrphanPictures({
    files: names.map(name => (typeof name === 'string' ? fileOf(name) : name)),
    userIds: [USER],
    wishlistIds: [LIST],
    pictureUrls,
    now: NOW,
  });
  return {
    ...report,
    orphans: report.orphans.map(({ file, reason }) => [file.name, reason]),
    unknown: report.unknown.map(({ name }) => name),
  };
};

describe('findOrphanPictures', () => {
  it.each([
    ['a picture', `pictures/users/${DELETED_USER}/${PICTURE}`],
    ['a picture at the older path', `pictures/${DELETED_USER}/${PICTURE}`],
    ['the image of a list', `pictures/wishlists/${DELETED_LIST}/logo`],
  ])('should find %s whose owner is deleted', (_, name) => {
    expect(find([name]).orphans).toEqual([[name, 'owner deleted']]);
  });

  it.each([
    ['a user', `pictures/users/${USER}/${PICTURE}`],
    ['a list', `pictures/wishlists/${LIST}/logo`],
  ])('should find what %s no longer shows', (_, name) => {
    expect(find([name], ['https://lh3.googleusercontent.com/a/photo']).orphans).toEqual([[name, 'no longer shown']]);
  });

  it.each([
    ['its plain address', (name: string) => `${BUCKET_URL}/${name}`],
    ['an encoded address', (name: string) => `${BUCKET_URL}/${encodeURIComponent(name)}`],
    [
      'a download address',
      (name: string) => `https://firebasestorage.googleapis.com/v0/b/b/o/${encodeURIComponent(name)}?alt=media`,
    ],
  ])('should keep a picture shown by %s', (_, urlOf) => {
    const name = `pictures/users/${USER}/${PICTURE}`;

    expect(find([name], [urlOf(name)])).toEqual({ orphans: [], shownCount: 1, recentCount: 0, unknown: [] });
  });

  it('should keep the picture of a deleted account that another account took over', () => {
    const name = `pictures/users/${DELETED_USER}/${PICTURE}`;

    expect(find([name], [`${BUCKET_URL}/${name}`]).orphans).toEqual([]);
  });

  it('should leave a picture sent less than a day ago, whose row may not be saved yet', () => {
    const name = `pictures/users/${DELETED_USER}/${PICTURE}`;

    const report = find([fileOf(name, new Date('2026-12-25T11:59:00Z'))]);

    expect(report).toEqual({ orphans: [], shownCount: 0, recentCount: 1, unknown: [] });
  });

  it('should never take a file that the API does not write', () => {
    const names = ['backup.sql', 'pictures/logo.png', `pictures/users/${DELETED_USER}`, `other/${DELETED_USER}/a`];

    expect(find(names)).toEqual({ orphans: [], shownCount: 0, recentCount: 0, unknown: names });
  });

  it('should read an address with a stray percent sign', () => {
    const name = `pictures/users/${USER}/${PICTURE}`;

    expect(find([name], ['https://shop.example/100%-coton.jpg', `${BUCKET_URL}/${name}`]).shownCount).toBe(1);
  });
});
