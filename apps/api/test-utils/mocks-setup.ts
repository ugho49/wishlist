/** biome-ignore-all lint/nursery/useTopLevelDescribe: preloaded before every unit spec, this hook runs before each of their tests */
import { beforeEach, jest } from 'bun:test';

/**
 * Every mock starts each test empty. Unlike `mock.clearAllMocks()`, it also drops the answers a test prepared with
 * `mockResolvedValueOnce()` and never used, which the next test would receive.
 */
beforeEach(() => {
  jest.resetAllMocks();
});
