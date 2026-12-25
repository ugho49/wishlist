import type { GraphQLContext } from '@znight/graphql';

import { Hooks, Injectable, type OnStart } from '@znight/core';
import { getLogger } from '@znight/observability';
import { type DocumentNode, print as graphqlPrint, Kind, visit } from 'graphql';

import { isSecretField, MASKED, maskSecrets } from '../logging/mask-secrets';

/** On top of the fields masked in every log: names too common to be masked outside of an operation's arguments. */
const SENSITIVE_ARGUMENTS = new Set(['code', 'auth']);

function isSensitive(name: string): boolean {
  return isSecretField(name) || SENSITIVE_ARGUMENTS.has(name.toLowerCase());
}

export function obfuscateQuery(document: DocumentNode): string {
  const sanitizedDoc = visit(document, {
    Argument(node) {
      if (isSensitive(node.name.value)) {
        return {
          ...node,
          value: { kind: Kind.STRING, value: MASKED },
        };
      }
    },
    ObjectField(node) {
      if (isSensitive(node.name.value)) {
        return {
          ...node,
          value: { kind: Kind.STRING, value: MASKED },
        };
      }
    },
  });

  return graphqlPrint(sanitizedDoc);
}

export function obfuscateSensitiveData(data: unknown): unknown {
  return maskSecrets(data, { isSecret: isSensitive });
}

/**
 * One log entry per GraphQL operation, with the redacted query and variables (the previous Yoga
 * logging plugin).
 */
@Injectable()
export class GraphQLOperationLogger implements OnStart {
  private readonly logger = getLogger('GraphQLLoggerPlugin');

  constructor(private readonly hooks: Hooks) {}

  onStart(): void {
    this.hooks.on('graphql:operation', event => {
      // Like the previous Yoga plugin: only executed operations (not parse or validation failures)
      if (event.outcome === 'rejected' || event.operationType === undefined) return;

      const context = event.context as GraphQLContext | undefined;
      const document = context?.document;
      const logArgs = {
        query: document ? obfuscateQuery(document) : undefined,
        operationType: event.operationType,
        operationName: event.operationName ?? 'anonymous',
        variables: obfuscateSensitiveData(context?.variables),
      };

      if (event.errors && event.errors.length > 0) {
        this.logger.error(`GraphQL ${event.operationType} errors`, {
          ...logArgs,
          errors: event.errors.map(error => ({ code: error.code, message: error.message })),
        });
        return;
      }

      this.logger.info(`Executed GraphQL ${event.operationType}`, logArgs);
    });
  }
}
