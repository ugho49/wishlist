import { runMigrations, startTestServices, stopTestServices } from '../api/test-utils/test-services';
import { API_URL, FRONT_URL } from './servers';

// Its own containers: the integration tests can run at the same time
process.env['COMPOSE_PROJECT_NAME'] = 'wishlist-e2e';

// Ctrl+C reaches Playwright too: wait for it, then stop the containers
process.on('SIGINT', () => undefined);

startTestServices();
let exitCode = 1;
try {
  runMigrations();

  const tests = Bun.spawn(['bunx', 'playwright', 'test', ...process.argv.slice(2)], {
    cwd: import.meta.dirname,
    stdio: ['inherit', 'inherit', 'inherit'],
    env: {
      ...process.env,
      PORT: new URL(API_URL).port,
      FRONTEND_BASE_URL: FRONT_URL,
      // Every account of the tests comes from the same address
      RATE_LIMIT_SIGN_UP_PER_IP: '1000',
      RATE_LIMIT_LOGIN_PER_IP: '1000',
      DD_TRACE_ENABLED: 'false',
    },
  });
  exitCode = await tests.exited;
} finally {
  stopTestServices();
}
process.exit(exitCode);
