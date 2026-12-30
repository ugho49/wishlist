import type { MailPayload, MailProvider } from './mail.type';

import { EventPublisher } from '@znight/events';
import { type Job, UnrecoverableError } from 'bullmq';

import { createMock } from '../../../test-utils/mocks';
import { PostponeJobError } from '../queue/queue.type';
import { MailProcessor } from './mail.processor';
import { MailQuotaExceededError, MailTemplate } from './mail.type';
import { MailLostEvent } from './mail-lost.event';
import { MailQuotaReachedEvent } from './mail-quota-reached.event';
import { PostponedMails } from './postponed-mails';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

describe('MailProcessor', () => {
  const mailProvider = createMock<MailProvider>();
  const postponedMails = createMock<PostponedMails>();
  const eventBus = createMock<EventPublisher>();
  const processor = new MailProcessor(mailProvider, postponedMails, eventBus);

  const queuedAt = new Date('2026-12-30T18:00:00Z');
  const place = new Date('2026-12-31T00:05:00Z');
  const jobOf = (template: MailTemplate) =>
    ({ data: { to: 'lea@test.fr', template }, timestamp: queuedAt.getTime() }) as Job<MailPayload>;

  beforeEach(() => {
    mock.clearAllMocks();
    postponedMails.takePlace.mockResolvedValue(place);
  });

  it('should send the email', async () => {
    const job = jobOf(MailTemplate.ADDED_TO_EVENT);

    await processor.process(job);

    expect(mailProvider.send).toHaveBeenCalledExactlyOnceWith(job.data);
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  it('should leave the other refusals to the attempts of the queue', async () => {
    mailProvider.send.mockRejectedValueOnce(new Error('Service unavailable'));

    await expect(processor.process(jobOf(MailTemplate.ADDED_TO_EVENT))).rejects.toThrow('Service unavailable');
    expect(postponedMails.takePlace).not.toHaveBeenCalled();
    expect(eventBus.publish).not.toHaveBeenCalled();
  });

  describe('when the quota is reached', () => {
    beforeEach(() => {
      mailProvider.send.mockRejectedValueOnce(new MailQuotaExceededError('Quota reached'));
    });

    it('should postpone the email', async () => {
      const refusal = processor.process(jobOf(MailTemplate.ADDED_TO_EVENT));

      await expect(refusal).rejects.toBeInstanceOf(PostponeJobError);
      await expect(refusal).rejects.toMatchObject({ until: place });
      expect(postponedMails.takePlace).toHaveBeenCalledExactlyOnceWith(queuedAt);
      expect(eventBus.publish).toHaveBeenCalledExactlyOnceWith(new MailQuotaReachedEvent());
    });

    it('should give up on an email that no day can take', async () => {
      postponedMails.takePlace.mockResolvedValueOnce(undefined);

      await expect(processor.process(jobOf(MailTemplate.ADDED_TO_EVENT))).rejects.toBeInstanceOf(UnrecoverableError);
    });

    it.each([MailTemplate.VERIFY_EMAIL, MailTemplate.RESET_PASSWORD, MailTemplate.CONFIRM_EMAIL_CHANGE])(
      'should give up on what is useless the next day: %s',
      async template => {
        await expect(processor.process(jobOf(template))).rejects.toBeInstanceOf(UnrecoverableError);
        expect(postponedMails.takePlace).not.toHaveBeenCalled();
        expect(eventBus.publish).toHaveBeenCalledExactlyOnceWith(new MailQuotaReachedEvent());
      },
    );
  });

  it('should tell that an email is lost, without its recipient', async () => {
    await processor.onLost(jobOf(MailTemplate.VERIFY_EMAIL));

    expect(eventBus.publish).toHaveBeenCalledExactlyOnceWith(
      new MailLostEvent({ template: MailTemplate.VERIFY_EMAIL }),
    );
  });
});
