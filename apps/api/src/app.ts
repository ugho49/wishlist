import type { Plugin } from '@znight/core';

import { ConfigPlugin, env } from '@znight/config';
import { EventsPlugin } from '@znight/events';
import { GraphQLPlugin } from '@znight/graphql';
import { HttpPlugin } from '@znight/http';
import { bunAdapter } from '@znight/http/bun';
import { ObservabilityPlugin } from '@znight/observability';
import { OpenApiPlugin } from '@znight/openapi';

import { Public } from './auth/infrastructure/decorators/public.metadata';
import { AccessGuard } from './auth/infrastructure/guards/access.guard';
import { AuthenticationGuard } from './auth/infrastructure/guards/authentication.guard';
import { RateLimitGuard } from './auth/infrastructure/guards/rate-limit.guard';
import { UploadExceptionMapper } from './core/bucket/upload-exception.mapper';
import { CoreConfig } from './core/core.config';
import { DatadogErrorTracker } from './core/filters/datadog-error.tracker';
import { InternalErrorResultMapper, RejectionResultMapper } from './core/graphql/rejection.mapper';
import { loggingOptions } from './helpers';

export const SERVICE_NAME = 'wishlist-api';

/**
 * Seconds a connection may stay unused. The 10 s of `Bun.serve()` would close the ones that the reverse proxy keeps
 * open to use them again (90 s for Traefik).
 */
const IDLE_TIMEOUT_IN_SECONDS = 120;

export type AppPluginsOptions = {
  port?: number;
  logLevel?: 'silent' | 'info' | 'debug';
};

export function createPlugins(options: AppPluginsOptions = {}): Plugin[] {
  return [
    // Bun already loads `.env` into process.env (with ${VAR} expansion)
    ConfigPlugin.configure({ loaders: [env({ env: process.env })] }),
    ObservabilityPlugin.configure(container => ({
      logging: {
        ...loggingOptions({ serviceName: SERVICE_NAME, pretty: !container.get(CoreConfig).isProduction }),
        ...(options.logLevel ? { level: options.logLevel } : {}),
      },
      // dd-trace instruments the server (see tracer.ts)
      tracing: false,
      metrics: false,
    })),
    EventsPlugin.configure(),
    HttpPlugin.configure(container => ({
      adapter: bunAdapter({ serveOptions: { idleTimeout: IDLE_TIMEOUT_IN_SECONDS } }),
      port: options.port ?? container.get(CoreConfig).port,
      host: '0.0.0.0',
      cors: { origin: '*' },
      // Nothing does it in front of the API
      compression: true,
      // Browsers only follow it over https: it changes nothing in local
      securityHeaders: { hsts: true },
      trustProxy: ['loopback', 'private'],
      requestIdHeader: 'x-request-id',
      guards: [AuthenticationGuard, AccessGuard],
      exceptionMappers: [DatadogErrorTracker, UploadExceptionMapper],
    })),
    GraphQLPlugin.configure(container => ({
      http: { meta: [Public.meta()], get: false },
      // AccessGuard first: a call refused for access never counts against a rate limit
      guards: [AccessGuard, RateLimitGuard],
      resultMappers: [RejectionResultMapper, InternalErrorResultMapper],
      graphiql: !container.get(CoreConfig).isProduction,
      introspection: !container.get(CoreConfig).isProduction,
    })),
    OpenApiPlugin.configure(container => ({
      enabled: !container.get(CoreConfig).isProduction,
      ui: 'swagger',
      uiPath: '/swagger',
      meta: [Public.meta()],
    })),
  ];
}
