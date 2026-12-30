import type { RequestApp } from '@wishlist/api-test-utils';
import type { MailPayload } from './mail.type';

import { useTestApp } from '@wishlist/api-test-utils';
import { Queue } from 'bullmq';
import { DateTime } from 'luxon';

import { QueueConfig } from '../queue/queue.config';
import { QueueName } from '../queue/queues.definitions';
import { MailService } from './mail.service';
import { MailQuotaExceededError, MailTemplate } from './mail.type';
import { MaildevMailProvider } from './providers/maildev.provider';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, type Mock, spyOn } from 'bun:test';

describe('Quota of the emails', () => {
  const { getRequest, getFixtures, getProvider, getSentPushes } = useTestApp();

  const notice: MailPayload = {
    to: 'lea@test.fr',
    subject: 'Votre adresse a changé',
    template: MailTemplate.EMAIL_CHANGED_SUCCESS,
    context: { email: 'lea@test.fr' },
  };
  const code: MailPayload = {
    to: 'tom@test.fr',
    subject: 'Votre code de confirmation',
    template: MailTemplate.VERIFY_EMAIL,
    context: { verificationCode: '123456', url: 'https://app.test/verify-email' },
  };

  let request: RequestApp;
  let queue: Queue;
  let send: Mock<MaildevMailProvider['send']>;

  const countMails = async () => {
    const query = /* GraphQL */ `
      query AdminQueues {
        adminQueues { ... on AdminQueues { waitingMailsCount lostMailsCount } }
      }
    `;
    const res = await request.post('/graphql').send({ query }).expect(200);
    return res.body.data.adminQueues;
  };

  const alerts = async () => (await getSentPushes()).map(({ message }) => message.tag);

  beforeAll(() => {
    const { host, port, password, db } = getProvider(QueueConfig);
    queue = new Queue(QueueName.MAILS, { connection: { host, port, password: password || undefined, db } });
  });

  beforeEach(async () => {
    request = await getRequest({ signedAs: 'ADMIN_USER' });
    const fixtures = getFixtures();
    await fixtures.insertPushSubscription({
      userId: await fixtures.getSignedUserId('ADMIN_USER'),
      endpoint: 'https://fcm.googleapis.com/fcm/send/admin',
    });
    await fixtures.insertPushSubscription({
      userId: await fixtures.insertUser({ email: 'user@test.fr', firstname: 'User', lastname: 'Test' }),
      endpoint: 'https://fcm.googleapis.com/fcm/send/user',
    });
    send = spyOn(MaildevMailProvider.prototype, 'send').mockRejectedValue(new MailQuotaExceededError('Quota reached'));
  });

  // The other tests count the emails too
  afterEach(async () => {
    send.mockRestore();
    await queue.drain(true);
    await queue.clean(0, 0, 'failed');
  });

  afterAll(() => queue.close());

  it('should keep the refused emails for the next quota, and tell the admins once', async () => {
    await getProvider(MailService).sendMail(notice);
    await getProvider(MailService).sendMail({ ...notice, to: 'zoe@test.fr' });

    expect(await alerts()).toEqual(['admin-mail-quota']);
    expect(await countMails()).toEqual({ waitingMailsCount: 2, lostMailsCount: 0 });

    const [job] = await queue.getDelayed();
    const leavesAt = DateTime.fromMillis(Number(job?.timestamp) + Number(job?.delay), { zone: 'utc' });
    expect(job?.attemptsMade).toBe(0);
    expect(leavesAt.diff(DateTime.utc().endOf('day'), 'minutes').minutes).toBeWithin(0, 10);
  });

  it('should send a postponed email once the quota is back', async () => {
    await getProvider(MailService).sendMail(notice);
    await alerts();
    send.mockResolvedValue(undefined);

    const [job] = await queue.getDelayed();
    await job?.promote();
    await alerts();

    expect(send.mock.lastCall?.[0]).toMatchObject({ to: 'lea@test.fr' });
    expect(await countMails()).toEqual({ waitingMailsCount: 0, lostMailsCount: 0 });
  });

  it('should count a code as lost: it would not work the next day', async () => {
    await getProvider(MailService).sendMail(code);

    expect((await alerts()).sort()).toEqual(['admin-mail-lost', 'admin-mail-quota']);
    expect(await countMails()).toEqual({ waitingMailsCount: 0, lostMailsCount: 1 });
  });
});
