/** biome-ignore-all lint/nursery/useTopLevelDescribe: preloaded before every test file, this afterAll is the global teardown */
import { runMigrations, startTestServices, stopTestServices } from './test-services';
import { afterAll } from 'bun:test';

startTestServices();
runMigrations();

afterAll(() => {
  stopTestServices();
});
