import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { LinkSigner } from '../../auth/infrastructure/link-signer';
import { PostgresNewsRepository } from '../../repositories/impl/postgres-news.repository';
import { SendNewsUseCase } from '../application/command/send-news.use-case';
import { CURRENT_NEWS_EDITION } from '../domain/news-edition';

describe('Sending the news', () => {
  const { getRequest, getFixtures, getProvider, expectTable, expectMail, runSql } = useTestApp();

  const send = (limit: number) => getProvider(SendNewsUseCase).execute({ limit, pauseInMs: 0 });
  const count = () => getProvider(PostgresNewsRepository).countRecipients(CURRENT_NEWS_EDITION);

  const insertUser = async (name: string, changes = '', createdAt = '2025-01-01') => {
    const id = await getFixtures().insertUser({ email: `${name}@test.fr`, firstname: name, lastname: 'TEST' });
    await runSql(`UPDATE "user" SET created_at = '${createdAt}' ${changes} WHERE id = '${id}'`);
    return id;
  };

  it('should only go to the active accounts that knew the app before, and want the news', async () => {
    await insertUser('known');
    await insertUser('disabled', ', is_enabled = false');
    await insertUser('unverified', ', email_verified_at = null');
    await insertUser('newcomer', '', '2026-12-26');
    const unsubscribed = await insertUser('unsubscribed');
    await runSql(
      `INSERT INTO ${Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE} (user_id, type, channel) VALUES ('${unsubscribed}', 'news', 'none')`,
    );

    expect(await count()).toEqual({ received: 0, remaining: 1 });
    expect(await send(10)).toEqual({ sent: 1 });

    await expectMail()
      .hasNumberOfEmails(1)
      .hasReceivers(['known@test.fr'])
      .hasSubject('Wishlist fait peau neuve')
      .check();
  });

  it('should go by batches, the last seen first, and never twice to the same person', async () => {
    const [longAgo, yesterday, never] = [
      await insertUser('long-ago'),
      await insertUser('yesterday'),
      await insertUser('never'),
    ];
    for (const [userId, lastUsedAt] of [
      [longAgo, '2026-09-01'],
      [yesterday, '2026-12-24'],
    ] as const) {
      const expiresAt = new Date('2027-01-01');
      const sessionId = await getFixtures().insertUserSession({ userId, tokenHash: `hash-${lastUsedAt}`, expiresAt });
      await runSql(`UPDATE user_session SET last_used_at = '${lastUsedAt}' WHERE id = '${sessionId}'`);
    }

    expect(await send(1)).toEqual({ sent: 1 });
    await expectTable(Fixtures.NEWS_RECEIPT_TABLE)
      .hasNumberOfRows(1)
      .row(0)
      .toMatchObject({ user_id: yesterday, edition: CURRENT_NEWS_EDITION.id });

    expect(await send(1)).toEqual({ sent: 1 });
    expect((await runSql('SELECT user_id FROM news_receipt')).map(row => row['user_id'])).not.toContain(never);

    expect(await send(10)).toEqual({ sent: 1 });
    expect(await send(10)).toEqual({ sent: 0 });
    expect(await count()).toEqual({ received: 3, remaining: 0 });
    await expectMail().hasNumberOfEmails(3).check();
  });

  it('should carry a link that turns the news off without signing in', async () => {
    const userId = await insertUser('marie');
    await send(1);

    const token = getProvider(LinkSigner).sign('notification:news', userId);
    await expectMail()
      .mailTo('marie@test.fr')
      .hasLink(new RegExp(`/stop-emails/notifications/news/${token}$`));

    const request = await getRequest();
    await request
      .post('/graphql')
      .send({
        query: 'mutation ($input: TurnOffNotificationInput!) { turnOffNotification(input: $input) { __typename } }',
        variables: { input: { type: 'NEWS', token } },
      })
      .expect(200);

    await expectTable(Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE)
      .hasNumberOfRows(1)
      .row(0)
      .toMatchObject({ user_id: userId, type: 'news', channel: 'none' });
  });
});
