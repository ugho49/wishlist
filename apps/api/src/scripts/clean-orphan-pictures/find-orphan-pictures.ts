export type StoredFile = {
  name: string;
  sizeInBytes: number;
  updatedAt: Date;
};

export type OrphanReason = 'owner deleted' | 'no longer shown';

export type OrphanPicture<T extends StoredFile = StoredFile> = {
  file: T;
  reason: OrphanReason;
};

export type OrphanPicturesReport<T extends StoredFile = StoredFile> = {
  orphans: OrphanPicture<T>[];
  /** Files that an account, a list or a wish still shows. */
  shownCount: number;
  /** Not shown, but too young to tell: their row may not be saved yet. */
  recentCount: number;
  /** Files stored under a path that the API does not write: never touched. */
  unknown: T[];
};

const RECENT_IN_MS = 24 * 60 * 60 * 1000;

const ID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const LIST_PICTURE = new RegExp(`^pictures/wishlists/(${ID})/logo$`);
/** The first versions of the API stored them without `users/`. */
const USER_PICTURE = new RegExp(`^pictures/(?:users/)?(${ID})/[^/]+$`);

/** The path in the bucket behind a public address, whose slashes may be encoded. */
function storedPathOf(url: string): string | undefined {
  let decoded = url;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    // Not ours: a shop can have a stray `%` in its addresses
  }
  return decoded.match(/pictures\/[^?#]+/)?.[0];
}

/**
 * Sorts the pictures of the bucket: those that are still shown, and those left behind by a deleted account or list, or by
 * a picture replaced or removed. A file that any row still points to is kept, even when its first owner is gone: merging
 * two accounts can hand a picture over.
 */
export function findOrphanPictures<T extends StoredFile>(input: {
  files: T[];
  userIds: Iterable<string>;
  wishlistIds: Iterable<string>;
  /** Every picture address of the database, those of other sites included. */
  pictureUrls: Iterable<string>;
  now: Date;
}): OrphanPicturesReport<T> {
  const userIds = new Set(input.userIds);
  const wishlistIds = new Set(input.wishlistIds);
  const shownPaths = new Set([...input.pictureUrls].map(storedPathOf));

  const report: OrphanPicturesReport<T> = { orphans: [], shownCount: 0, recentCount: 0, unknown: [] };

  for (const file of input.files) {
    const wishlistId = file.name.match(LIST_PICTURE)?.[1];
    const userId = file.name.match(USER_PICTURE)?.[1];

    if (shownPaths.has(file.name)) report.shownCount += 1;
    else if (!wishlistId && !userId) report.unknown.push(file);
    else if (input.now.getTime() - file.updatedAt.getTime() < RECENT_IN_MS) report.recentCount += 1;
    else {
      const ownerExists = wishlistId ? wishlistIds.has(wishlistId) : userIds.has(userId ?? '');
      report.orphans.push({ file, reason: ownerExists ? 'no longer shown' : 'owner deleted' });
    }
  }

  return report;
}
