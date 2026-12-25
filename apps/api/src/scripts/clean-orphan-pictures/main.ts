/**
 * Lists the pictures of the bucket that nothing shows any more, and deletes them only when asked:
 *
 *   bun run src/scripts/clean-orphan-pictures/main.ts               lists, changes nothing
 *   bun run src/scripts/clean-orphan-pictures/main.ts --delete 42   deletes them for good, if there are still 42
 *
 * To be run in the container of the API, which has the database and the bucket of the same environment.
 */

import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { schema } from '@wishlist/api-drizzle';
import { SQL } from 'bun';
import { isNotNull } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/bun-sql';
import { cert, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';

import { findOrphanPictures } from './find-orphan-pictures';

const DELETIONS_AT_ONCE = 20;

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var ${name}`);
  return value;
}

/** Undefined when the script only lists. */
function readExpectedCount(): number | undefined {
  const { values } = parseArgs({ options: { delete: { type: 'string' } } });
  if (values.delete === undefined) return undefined;
  if (!/^\d+$/.test(values.delete)) throw new Error('--delete takes the number of files that the list gave');
  return Number(values.delete);
}

async function listFiles() {
  const keyPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH ?? resolve(import.meta.dir, '../../../firebase/firebase-config.json');
  initializeApp({ credential: cert(keyPath), storageBucket: requiredEnv('FIREBASE_BUCKET_NAME') });

  const [files] = await getStorage().bucket().getFiles();

  return files.map(file => ({
    name: file.name,
    sizeInBytes: Number(file.metadata.size ?? 0),
    updatedAt: new Date(file.metadata.updated ?? Date.now()),
    // Only this version: a picture sent again to the same path in the meantime stays
    remove: () => file.delete({ ignoreNotFound: true, ifGenerationMatch: file.metadata.generation }),
  }));
}

async function readDatabase() {
  const client = new SQL({
    adapter: 'postgres',
    hostname: requiredEnv('DB_HOST'),
    port: Number(process.env.DB_PORT ?? 5432),
    username: requiredEnv('DB_USERNAME'),
    password: requiredEnv('DB_PASSWORD'),
    database: requiredEnv('DB_NAME'),
  });
  const db = drizzle(client, { schema, casing: 'snake_case' });
  const { user, userAccount, wishlist, item } = schema;

  try {
    const users = await db.select({ id: user.id, url: user.pictureUrl }).from(user);
    const wishlists = await db.select({ id: wishlist.id, url: wishlist.logoUrl }).from(wishlist);
    const accounts = await db
      .select({ url: userAccount.pictureUrl })
      .from(userAccount)
      .where(isNotNull(userAccount.pictureUrl));
    const items = await db.select({ url: item.pictureUrl }).from(item).where(isNotNull(item.pictureUrl));

    return {
      userIds: users.map(({ id }) => id),
      wishlistIds: wishlists.map(({ id }) => id),
      pictureUrls: [...users, ...wishlists, ...accounts, ...items].flatMap(({ url }) => url ?? []),
    };
  } finally {
    await client.close();
  }
}

async function main() {
  const expectedCount = readExpectedCount();

  // The files first: a picture sent after this line is not in the list, and cannot be taken for an orphan
  const files = await listFiles();
  const { orphans, shownCount, recentCount, unknown } = findOrphanPictures({
    files,
    ...(await readDatabase()),
    now: new Date(),
  });

  for (const { file, reason } of orphans) {
    console.log(`${reason}\t${file.updatedAt.toISOString().slice(0, 10)}\t${file.name}`);
  }
  for (const { name } of unknown) console.log(`unknown, kept\t\t${name}`);

  const sizeInMb = orphans.reduce((total, { file }) => total + file.sizeInBytes, 0) / 1024 / 1024;
  const deletedOwners = orphans.filter(({ reason }) => reason === 'owner deleted').length;
  console.log(`
${files.length} files: ${shownCount} shown, ${recentCount} too recent to tell, ${unknown.length} unknown
${orphans.length} orphans (${sizeInMb.toFixed(1)} MB): ${deletedOwners} of a deleted account or list, ${orphans.length - deletedOwners} replaced or removed`);

  if (expectedCount === undefined) {
    console.log(orphans.length > 0 ? `\nNothing was deleted. To delete them for good: --delete ${orphans.length}` : '');
    return;
  }
  if (shownCount === 0) {
    throw new Error(
      'Nothing deleted: this database shows no file of this bucket, they are not of the same environment',
    );
  }
  if (expectedCount !== orphans.length) {
    throw new Error(`Nothing deleted: ${orphans.length} orphans, not ${expectedCount}. Read the list again`);
  }

  for (let index = 0; index < orphans.length; index += DELETIONS_AT_ONCE) {
    await Promise.all(orphans.slice(index, index + DELETIONS_AT_ONCE).map(({ file }) => file.remove()));
  }
  console.log(`\n${orphans.length} files deleted`);
}

try {
  await main();
} catch (error) {
  // The errors of the storage client print hundreds of lines
  console.error(`\n${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
