import type { QueryFunctionContext } from '@tanstack/react-query';

import { getValidAccessToken } from '../core/services/session-refresh';
import { environment } from '../environment';

const GRAPHQL_ENDPOINT = `${environment.apiBaseUrl}/graphql`;

/** No usable answer: the device is offline, or the API is down. Trying again later may work. */
export class ConnectionError extends Error {}

type GraphqlResponse<TData> = { data: TData; errors?: { message?: string }[] };

async function post<TData>(body: string, signal: AbortSignal | undefined): Promise<GraphqlResponse<TData>> {
  try {
    const token = await getValidAccessToken();
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body,
      signal,
    });
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ConnectionError('The API could not be reached', { cause: error });
  }
}

const hasInternalError = (data: object) =>
  Object.values(data).some(result => result?.__typename === 'InternalErrorRejection');

export const fetchGql =
  <TData, TVariables>(
    query: string | { toString(): string },
    variables?: TVariables,
  ): ((context?: QueryFunctionContext) => Promise<TData>) =>
  async context => {
    const json = await post<TData>(JSON.stringify({ query: String(query), variables }), context?.signal);

    if (json.errors) {
      throw new ConnectionError(json.errors[0]?.message || 'An error occurred');
    }

    // Only a query has a context. A mutation answers its rejection, which says what went wrong
    if (context && json.data && hasInternalError(json.data)) {
      throw new ConnectionError('The API failed to answer');
    }

    return json.data;
  };
