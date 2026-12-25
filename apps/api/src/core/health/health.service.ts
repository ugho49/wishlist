import { Injectable } from '@znight/core';

import { CoreConfig } from '../core.config';
import { DatabaseHealthIndicator, type HealthIndicatorResult } from './database.indicator';

export type HealthCheckStatus = 'ok' | 'error';

/** The body of `GET /health`, the shape of the previous Terminus health check. */
export type HealthCheckResult = {
  status: HealthCheckStatus;
  /** The running version: the deployment waits until it is the new one. */
  version: string;
  info: HealthIndicatorResult;
  error: HealthIndicatorResult;
  details: HealthIndicatorResult;
};

@Injectable()
export class HealthService {
  constructor(
    private readonly databaseHealthIndicator: DatabaseHealthIndicator,
    private readonly config: CoreConfig,
  ) {}

  async check(): Promise<HealthCheckResult> {
    const results = [await this.databaseHealthIndicator.pingCheck()];
    const info: HealthIndicatorResult = {};
    const error: HealthIndicatorResult = {};
    const details: HealthIndicatorResult = {};

    for (const result of results) {
      for (const [key, value] of Object.entries(result)) {
        details[key] = value;
        if (value.status === 'up') info[key] = value;
        else error[key] = value;
      }
    }

    return {
      status: Object.keys(error).length === 0 ? 'ok' : 'error',
      version: this.config.apiVersion,
      info,
      error,
      details,
    };
  }
}
