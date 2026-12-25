/** biome-ignore-all lint/nursery/useTopLevelDescribe: useTestApp() is called inside a describe block, its hooks belong to that block */
import type { SQL } from 'bun';
import type { TableAssertSortOptions } from './table-assert';

import { type FeatureFlags, sleep } from '@wishlist/common';
import { HttpPlugin } from '@znight/http';
import { getLogger } from '@znight/observability';
import { TestApp } from '@znight/testing';
import axios, { type AxiosInstance } from 'axios';
import Redis from 'ioredis';
import request from 'supertest';

import { metadata } from '../src/.znight/container.generated';
import { createPlugins } from '../src/app';
import { LaunchDarklyFeatureFlagProvider } from '../src/core/feature-flag/providers/launchdarkly.provider';
import { type PushMessage } from '../src/core/push/push.type';
import { WebPushSender } from '../src/core/push/web-push.sender';
import { QueueConfig } from '../src/core/queue/queue.config';
import { RATE_LIMIT_KEY_PREFIX } from '../src/core/rate-limit/valkey-rate-limiter';
import { Fixtures } from './fixtures';
import { MailsAssert } from './mail-assert';
import { TableAssert } from './table-assert';
import { afterAll, beforeAll, beforeEach, spyOn } from 'bun:test';

export type RequestApp = InstanceType<(typeof request)['agent']>;

export type SignedAs = 'BASE_USER' | 'ADMIN_USER' | 'SUPERADMIN_USER';

export type SentPush = { endpoint: string; message: PushMessage };

export function useTestApp() {
  let app: TestApp;
  let baseUrl: string;
  let sql: SQL;
  let logger: ReturnType<typeof getLogger>;
  let fixtures: Fixtures;
  let needToClearMails = false;
  let http: AxiosInstance;
  let valkey: Redis;
  // No LaunchDarkly in the tests: every flag is off, unless a test enables it with enableFeatureFlags()
  const enabledFeatureFlags = new Set<FeatureFlags>();
  // No push service in the tests: the messages the queue delivers are recorded here
  const sentPushes: SentPush[] = [];

  beforeAll(async () => {
    // only: 'all' so that every provider with lifecycle hooks (QueueService) starts like in production
    app = await TestApp.create({ metadata, plugins: createPlugins({ port: 0, logLevel: 'silent' }), only: 'all' });
    const address = app.get(HttpPlugin).address;
    if (!address) throw new Error('The HTTP server is not listening');
    baseUrl = `http://127.0.0.1:${address.port}`;
    logger = getLogger('UseTestApp');

    // the Postgres pool provided by DatabaseFactory (canonical token of Bun's SQL class)
    sql = app.get<SQL>('bun#SQL');
    http = axios.create({
      baseURL: `http://localhost:${process.env['DOCKER_MAIL_PORT_1080']}`,
    });
    await clearMails();

    fixtures = new Fixtures(sql);

    spyOn(app.get(LaunchDarklyFeatureFlagProvider), 'isEnabled').mockImplementation(async flag =>
      enabledFeatureFlags.has(flag),
    );

    spyOn(app.get(WebPushSender), 'send').mockImplementation((subscription, message) => {
      sentPushes.push({ endpoint: subscription.endpoint, message });
      return Promise.resolve('ok');
    });

    const queueConfig = app.get(QueueConfig);
    valkey = new Redis({
      host: queueConfig.host,
      port: queueConfig.port,
      password: queueConfig.password || undefined,
      db: queueConfig.db,
    });
  });

  beforeEach(async () => {
    enabledFeatureFlags.clear();
    sentPushes.length = 0;
    const promises = [truncateDatabase(), clearRateLimits()];
    if (needToClearMails) promises.push(clearMails());
    await Promise.all(promises);
    needToClearMails = false;
  });

  afterAll(async () => {
    await valkey.quit();
    await app.close();
  });

  async function truncateDatabase(): Promise<void> {
    logger.info('Truncating database ...');

    const allTables = await sql<{ schemaname: string; tablename: string }[]>`
      SELECT schemaname, tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public'
    `;
    const tables = allTables.map(row => `${row.schemaname}.${row.tablename}`);

    for (const table of tables) {
      await sql.unsafe(`TRUNCATE TABLE ${table} CASCADE`);
    }

    logger.info(`Database truncated (${tables.length} tables) ✅`);
  }

  /** Every test starts with fresh rate limit counters (they live in Valkey, not in the database). */
  async function clearRateLimits(): Promise<void> {
    const keys = await valkey.keys(`${RATE_LIMIT_KEY_PREFIX}*`);
    if (keys.length > 0) await valkey.del(...keys);
  }

  async function clearMails(): Promise<void> {
    await sleep(100);
    await http.delete('/api/email/all');
    logger.info('Mails cleared ✅');
  }

  return {
    expectTable: (table: string, sortOptions?: TableAssertSortOptions) => new TableAssert(sql, table, sortOptions),
    expectMail: () => {
      needToClearMails = true;
      return new MailsAssert(http);
    },
    getFixtures: () => fixtures,
    /** Turns these feature flags on for every user, until the end of the test. */
    enableFeatureFlags: (...flags: FeatureFlags[]) => {
      for (const flag of flags) enabledFeatureFlags.add(flag);
    },
    /** Waits for the push queue to deliver `count` messages (to the fake push service), then returns them all. */
    waitForPushes: async (count: number, timeoutInMs = 3000): Promise<SentPush[]> => {
      const deadline = Date.now() + timeoutInMs;
      while (sentPushes.length < count && Date.now() < deadline) await sleep(50);
      return [...sentPushes];
    },
    /** Empties the mailbox now, for a test that counts the emails it sends whatever the previous tests sent. */
    clearMails,
    /** Counts `hits` on a rate limit counter (key without the `rl:` prefix), as if they had already been made. */
    fillRateLimit: async (key: string, hits: number): Promise<void> => {
      await valkey.set(`${RATE_LIMIT_KEY_PREFIX}${key}`, hits, 'EX', 3600);
    },
    /** Runs raw SQL with several statements allowed, such as a data migration file. */
    runSql: async (query: string): Promise<Record<string, unknown>[]> => [...(await sql.unsafe(query))],
    getRequest: async (options?: { signedAs?: SignedAs }): Promise<RequestApp> => {
      const requestAppServer = request.agent(baseUrl);
      let token = '';

      const loginViaGraphql = async (email: string, password: string) => {
        const res = await requestAppServer.post('/graphql').send({
          query: /* GraphQL */ `
            mutation Login($input: LoginInput!) {
              login(input: $input) {
                __typename
                ... on LoginOutput {
                  accessToken
                }
              }
            }
          `,
          variables: { input: { email, password } },
        });
        return res.body.data.login.accessToken as string;
      };

      if (options?.signedAs === 'BASE_USER') {
        await fixtures.insertBaseUser();
        token = await loginViaGraphql(Fixtures.BASE_USER_EMAIL, Fixtures.DEFAULT_USER_PASSWORD);
      }

      if (options?.signedAs === 'ADMIN_USER') {
        await fixtures.insertAdminUser();
        token = await loginViaGraphql(Fixtures.ADMIN_USER_EMAIL, Fixtures.DEFAULT_USER_PASSWORD);
      }

      if (options?.signedAs === 'SUPERADMIN_USER') {
        await fixtures.insertSuperAdminUser();
        token = await loginViaGraphql(Fixtures.SUPERADMIN_USER_EMAIL, Fixtures.DEFAULT_USER_PASSWORD);
      }

      return token ? requestAppServer.auth(token, { type: 'bearer' }) : requestAppServer;
    },
  };
}
