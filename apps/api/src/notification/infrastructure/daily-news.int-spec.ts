import { Fixtures, useTestApp } from '@wishlist/api-test-utils';

import { LinkSigner } from '../../auth/application/link-signer';
import { PostgresNewsRepository } from '../../repositories/impl/postgres-news.repository';
import { SendDailyNewsUseCase } from '../application/command/send-daily-news.use-case';
import { CURRENT_NEWS_EDITION } from '../domain/news-edition';

describe('Sending the news, one batch a day', () => {
  const { getRequest, getFixtures, getProvider, expectTable, expectMail, runSql } = useTestApp();

  const news = () => getProvider(PostgresNewsRepository);
  const sendDailyBatch = () => getProvider(SendDailyNewsUseCase).execute({ pauseInMs: 0 });

  const insertUser = async (name: string, changes = '', createdAt = '2025-01-01') => {
    const id = await getFixtures().insertUser({ email: `${name}@test.fr`, firstname: name, lastname: 'TEST' });
    await runSql(`UPDATE "user" SET created_at = '${createdAt}' ${changes} WHERE id = '${id}'`);
    return id;
  };

  it('should send nothing until an admin starts it', async () => {
    await insertUser('known');

    await sendDailyBatch();

    await expectMail().hasNumberOfEmails(0).check();
    await expectTable(Fixtures.NEWS_RECEIPT_TABLE).hasNumberOfRows(0);
  });

  it('should only go to the active accounts that knew the app before, and want the news', async () => {
    await insertUser('known');
    await insertUser('disabled', ', is_enabled = false');
    await insertUser('unverified', ', email_verified_at = null');
    await insertUser('newcomer', '', '2026-12-26');
    const unsubscribed = await insertUser('unsubscribed');
    await runSql(
      `INSERT INTO ${Fixtures.USER_NOTIFICATION_PREFERENCE_TABLE} (user_id, type, channel) VALUES ('${unsubscribed}', 'news', 'none')`,
    );
    await news().start(CURRENT_NEWS_EDITION);

    await sendDailyBatch();

    await expectMail()
      .hasNumberOfEmails(1)
      .hasReceivers(['known@test.fr'])
      .hasSubject('Wishlist fait peau neuve')
      .check();
  });

  it('should be over once everybody received it, and never go twice to the same person', async () => {
    await insertUser('marie');
    await insertUser('paul');
    await news().start(CURRENT_NEWS_EDITION);

    await sendDailyBatch();
    expect(await news().findProgress(CURRENT_NEWS_EDITION)).toEqual({ received: 2, receivedToday: 2, remaining: 0 });
    await expectTable(Fixtures.NEWS_SENDING_TABLE).hasNumberOfRows(0);

    await news().start(CURRENT_NEWS_EDITION);
    await sendDailyBatch();
    await expectMail().hasNumberOfEmails(2).check();
  });

  it('should count the batches of each day on their own', async () => {
    await insertUser('marie');
    const yesterday = await insertUser('yesterday');
    await runSql(
      `INSERT INTO ${Fixtures.NEWS_RECEIPT_TABLE} (user_id, edition, created_at) VALUES ('${yesterday}', '${CURRENT_NEWS_EDITION.id}', now() - interval '1 day')`,
    );

    const progress = await news().findProgress(CURRENT_NEWS_EDITION);

    expect(progress).toEqual({ received: 1, receivedToday: 0, remaining: 1 });
  });

  it('should start with the last seen', async () => {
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

    const next = (limit: number) => news().findRecipients({ edition: CURRENT_NEWS_EDITION, limit });

    expect((await next(10)).map(({ userId }) => userId as string)).toEqual([yesterday, longAgo, never]);
    expect(await next(1)).toHaveLength(1);
  });

  it('should carry a link that turns the news off without signing in', async () => {
    const userId = await insertUser('marie');
    await news().start(CURRENT_NEWS_EDITION);
    await sendDailyBatch();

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
