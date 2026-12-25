/**
 * Sends the current edition of the news (`CURRENT_NEWS_EDITION`, `libs/mail/src/templates/news.tsx`):
 *
 *   bun run src/scripts/send-news/main.ts                      counts who is left, sends nothing
 *   bun run src/scripts/send-news/main.ts --test me@mail.fr    sends it to this account only, whatever it received
 *   bun run src/scripts/send-news/main.ts --send 50            sends it for good to the next 50 accounts
 *
 * To be run in the container of the API. It can be stopped and started again: nobody receives the same edition twice.
 * The emails that Resend refuses (daily quota of the free plan) are in the queue `mails` of the BullMQ dashboard.
 */

import { parseArgs } from 'node:util';

import { createApplication } from '../../.znight/container.generated';
import { createPlugins } from '../../app';
import { SendNewsUseCase } from '../../notification/application/command/send-news.use-case';
import { CURRENT_NEWS_EDITION } from '../../notification/domain/news-edition';
import { PostgresNewsRepository } from '../../repositories/impl/postgres-news.repository';

function readArguments(): { testEmail?: string; limit?: number } {
  const { values } = parseArgs({ options: { test: { type: 'string' }, send: { type: 'string' } } });
  if (values.test !== undefined && values.send !== undefined) throw new Error('--test or --send, not both');
  if (values.send !== undefined && !/^[1-9]\d*$/.test(values.send))
    throw new Error('--send takes a number of accounts');

  return { testEmail: values.test, limit: values.send === undefined ? undefined : Number(values.send) };
}

async function main() {
  const { testEmail, limit } = readArguments();

  // On a free port, next to the API that already runs. Started, because the emails go through the queues
  const app = await createApplication({ plugins: createPlugins({ port: 0, logLevel: 'silent' }) });
  await app.start();

  try {
    const sendNews = app.get(SendNewsUseCase);

    if (testEmail !== undefined) {
      await sendNews.execute({ testEmail });
      console.log(`Test sent to ${testEmail}`);
      return;
    }

    if (limit !== undefined) {
      const { sent } = await sendNews.execute({ limit });
      console.log(`${sent} sent`);
    }

    const { received, remaining } = await app.get(PostgresNewsRepository).countRecipients(CURRENT_NEWS_EDITION);
    console.log(`Edition ${CURRENT_NEWS_EDITION.id}: ${received} received it, ${remaining} left`);
  } finally {
    await app.stop();
  }
}

try {
  await main();
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
