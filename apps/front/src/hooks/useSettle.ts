import type { ReactNode } from 'react';

import { useCallback } from 'react';

import {
  type BusinessRuleCode,
  type ExplainableRejection,
  isRejection,
  type RejectionOf,
  type RejectionTypename,
  rejectionMessage,
  type SuccessOf,
} from '../gql';
import { errorMessage } from '../utils/user-facing-error';
import { useToast } from './useToast';

type Result = { __typename: string };

type SettleOptions<R extends Result> = {
  /** Said once it worked. Nothing is said without it. */
  success?: ReactNode | ((result: SuccessOf<R>) => ReactNode);
  /** The words of this screen for some rejections, by code or by type. `rejectionMessage` has the usual ones. */
  messages?: Partial<Record<BusinessRuleCode | RejectionTypename, string>>;
};

// `rejectionMessage` needs the `code` of a business rule: a document that does not ask for it can't be settled
type CheckedOptions<R extends Result> = [RejectionOf<R>] extends [ExplainableRejection] ? SettleOptions<R> : never;

/**
 * Waits for a mutation and tells the user how it went: a rejection of the API or a failure of the network ends in a
 * toast. Answers what the API returned, or undefined when it did not work:
 *
 *   const settle = useSettle();
 *   const updated = await settle(updateEvent({ id, input }), { success: 'Évènement mis à jour' });
 *   if (updated) onClose();
 */
export function useSettle() {
  const { addToast } = useToast();

  return useCallback(
    async <R extends Result>(
      mutation: Promise<Record<string, R>>,
      options?: CheckedOptions<R>,
    ): Promise<SuccessOf<R> | undefined> => {
      const { success, messages }: SettleOptions<R> = options ?? {};

      let result: R;
      try {
        // A mutation document has a single field
        [result] = Object.values(await mutation) as [R];
      } catch (error) {
        addToast({ message: errorMessage(error), variant: 'error' });
        return undefined;
      }

      if (isRejection(result)) {
        const rejection = result as ExplainableRejection;
        const message =
          (rejection.__typename === 'BusinessRuleRejection' ? messages?.[rejection.code] : undefined) ??
          messages?.[rejection.__typename] ??
          rejectionMessage(rejection);
        addToast({ message, variant: 'error' });
        return undefined;
      }

      const settled = result as SuccessOf<R>;
      const message = typeof success === 'function' ? success(settled) : success;
      if (message) addToast({ message, variant: 'success' });
      return settled;
    },
    [addToast],
  );
}
