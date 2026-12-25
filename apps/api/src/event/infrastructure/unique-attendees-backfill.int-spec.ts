import { join } from 'node:path';
import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { SecretSantaStatus } from '../../secret-santa/domain/secret-santa-status.enum';
import { AttendeeRole } from '../domain/attendee-role.enum';

const MIGRATION_FILE = join(import.meta.dir, '../../../drizzle/migrations/0031_guard-concurrent-writes.sql');

/** The part of the migration that merges the duplicates: the new constraints are already there. */
const readBackfill = async () => {
  const statements = (await Bun.file(MIGRATION_FILE).text()).split('--> statement-breakpoint');
  const first = statements.findIndex(statement => statement.includes('CREATE TEMPORARY TABLE'));
  const last = statements.findLastIndex(statement => statement.includes('DROP TABLE'));
  return statements.slice(first, last + 1).join('\n');
};

const CONSTRAINTS = {
  event_attendee_event_id_user_id_key: '(event_id, user_id)',
  event_attendee_event_id_temp_user_email_key: '(event_id, temp_user_email)',
};

describe('Migration 0031_guard-concurrent-writes', () => {
  const { getFixtures, expectTable, runSql } = useTestApp();
  let fixtures: Fixtures;

  beforeEach(async () => {
    fixtures = getFixtures();
    for (const name of Object.keys(CONSTRAINTS)) {
      await runSql(`ALTER TABLE event_attendee DROP CONSTRAINT ${name}`);
    }
  });

  afterEach(async () => {
    await runSql('TRUNCATE event_attendee CASCADE');
    for (const [name, columns] of Object.entries(CONSTRAINTS)) {
      await runSql(`ALTER TABLE event_attendee ADD CONSTRAINT ${name} UNIQUE ${columns}`);
    }
  });

  const insertUser = (email: string) => fixtures.insertUser({ email, firstname: 'Jean', lastname: 'Test' });

  it('should keep the attendee with the most rights, and leave the others alone', async () => {
    const adaId = await insertUser('ada@test.fr');
    const eventId = await fixtures.insertEvent({ title: 'Noël', eventDate: new Date() });
    await fixtures.insertActiveAttendee({ eventId, userId: adaId });
    const creatorId = await fixtures.insertCreatorAttendee({ eventId, userId: adaId });
    await fixtures.insertPendingAttendee({ eventId, tempUserEmail: 'lea@test.fr' });
    await fixtures.insertPendingAttendee({ eventId, tempUserEmail: 'lea@test.fr' });
    await fixtures.insertPendingAttendee({ eventId, tempUserEmail: 'tom@test.fr' });

    await runSql(await readBackfill());

    await expectTable(Fixtures.EVENT_ATTENDEE_TABLE, { temp_user_email: 'ASC' })
      .hasNumberOfRows(3)
      .row(0)
      .toMatchObject({ temp_user_email: 'lea@test.fr' })
      .row(1)
      .toMatchObject({ temp_user_email: 'tom@test.fr' })
      .row(2)
      .toMatchObject({ id: creatorId, user_id: adaId });
  });

  it('should merge the participations of the same person in a draw, without changing who gives to whom', async () => {
    const [adaId, alanId, graceId] = await Promise.all(
      ['ada', 'alan', 'grace'].map(name => insertUser(`${name}@test.fr`)),
    );
    const { eventId, attendeeId: adaAttendeeId } = await fixtures.insertEventWithCreator({
      title: 'Noël',
      creatorId: adaId!,
    });
    const alanAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: alanId!, role: AttendeeRole.ADMIN });
    const alanAgainAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: alanId! });
    const graceAttendeeId = await fixtures.insertActiveAttendee({ eventId, userId: graceId! });

    const secretSantaId = await fixtures.insertSecretSanta({ eventId, status: SecretSantaStatus.STARTED });
    const participate = (attendeeId: string) => fixtures.insertSecretSantaUser({ secretSantaId, attendeeId });
    const ada = await participate(adaAttendeeId);
    const alanAgain = await participate(alanAgainAttendeeId);
    const alan = await participate(alanAttendeeId);
    const grace = await participate(graceAttendeeId);
    // Alan had drawn himself: he gives to the person that his duplicate had drawn
    const draw = (giver: string, receiver: string) =>
      runSql(`UPDATE secret_santa_user SET draw_user_id = '${receiver}' WHERE id = '${giver}'`);
    await draw(ada, alan);
    await draw(alan, grace);
    await draw(alanAgain, alan);
    await draw(grace, ada);
    await runSql(`UPDATE secret_santa_user SET exclusions = '{${alan}}' WHERE id = '${grace}'`);
    await runSql(`UPDATE secret_santa_user SET exclusions = '{${ada}}' WHERE id = '${alan}'`);

    await runSql(await readBackfill());

    await expectTable(Fixtures.EVENT_ATTENDEE_TABLE).hasNumberOfRows(3).check();
    await expectTable(Fixtures.SECRET_SANTA_USER_TABLE, { created_at: 'ASC' })
      .hasNumberOfRows(3)
      .row(0)
      .toMatchObject({ id: ada, draw_user_id: alanAgain })
      .row(1)
      .toMatchObject({ id: alanAgain, attendee_id: alanAttendeeId, draw_user_id: grace, exclusions: [ada] })
      .row(2)
      .toMatchObject({ id: grace, draw_user_id: ada, exclusions: [alanAgain] });
  });
});
