import { join } from 'node:path';
import { Fixtures, useTestApp } from '@wishlist/api-test-utils';
import { DateTime } from 'luxon';

import { SecretSantaStatus } from '../../secret-santa/domain/secret-santa-status.enum';
import { WishlistMode } from '../../wishlist/domain/wishlist-mode.enum';

const MIGRATION_FILE = join(import.meta.dir, '../../../drizzle/migrations/0029_keep-draw-reservations-secret.sql');

const daysAgo = (days: number) => DateTime.now().minus({ days }).toJSDate();

describe('Migration 0029_keep-draw-reservations-secret', () => {
  const { getFixtures, expectTable, runSql } = useTestApp();
  let fixtures: Fixtures;

  beforeEach(() => {
    fixtures = getFixtures();
  });

  it('should mark only the reservations made between participants of a running draw, on a surprise list', async () => {
    const ownerId = await fixtures.insertUser({ email: 'owner@test.fr', firstname: 'Ada', lastname: 'Lovelace' });
    const santaId = await fixtures.insertUser({ email: 'santa@test.fr', firstname: 'Alan', lastname: 'Turing' });
    const guestId = await fixtures.insertUser({ email: 'guest@test.fr', firstname: 'Grace', lastname: 'Hopper' });

    const insertEventWithDraw = async (title: string, status: SecretSantaStatus) => {
      const { eventId, attendeeId } = await fixtures.insertEventWithCreator({ title, creatorId: ownerId });
      const santaAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: santaId });
      await fixtures.insertActiveAttendee({ eventId, userId: guestId });
      const secretSantaId = await fixtures.insertSecretSanta({ eventId, status });
      await fixtures.insertSecretSantaUser({ secretSantaId, attendeeId });
      await fixtures.insertSecretSantaUser({ secretSantaId, attendeeId: santaAttendeeId });
      return eventId;
    };

    const drawnEventId = await insertEventWithDraw('Tirage fait', SecretSantaStatus.STARTED);
    const notDrawnEventId = await insertEventWithDraw('Pas encore tiré', SecretSantaStatus.CREATED);

    const list = (eventId: string, mode: WishlistMode) =>
      fixtures.insertWishlist({ eventIds: [eventId], userId: ownerId, title: 'Liste', mode });
    const drawnWishlistId = await list(drawnEventId, WishlistMode.SURPRISE);
    const sharedWishlistId = await list(drawnEventId, WishlistMode.SHARED);
    const notDrawnWishlistId = await list(notDrawnEventId, WishlistMode.SURPRISE);

    const reserve = (wishlistId: string, takerId: string, days: number) =>
      fixtures.insertItem({ wishlistId, name: 'Souhait', takerId, takenAt: daysAgo(days) });
    await reserve(drawnWishlistId, santaId, 4);
    await reserve(drawnWishlistId, guestId, 3);
    await reserve(sharedWishlistId, santaId, 2);
    await reserve(notDrawnWishlistId, santaId, 1);

    // The column is already there: only its backfill runs again
    const [, backfill] = (await Bun.file(MIGRATION_FILE).text()).split('--> statement-breakpoint');
    await runSql(backfill ?? '');

    await expectTable(Fixtures.ITEM_TAKER_TABLE, { taken_at: 'ASC' })
      .hasNumberOfRows(4)
      .row(0)
      .toMatchObject({ user_id: santaId, made_during_draw: true })
      .row(1)
      .toMatchObject({ user_id: guestId, made_during_draw: false })
      .row(2)
      .toMatchObject({ made_during_draw: false })
      .row(3)
      .toMatchObject({ made_during_draw: false });
  });
});
