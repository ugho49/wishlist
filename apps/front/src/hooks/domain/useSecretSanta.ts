import type { EventId } from '@wishlist/common';

import { isRejection, useGetSecretSantaForEventQuery } from '../../gql';

export const useSecretSanta = (eventId: EventId) => {
  const { data, isLoading } = useGetSecretSantaForEventQuery(
    { eventId },
    {
      // The `secretSanta` field is nullable: it resolves to null when no secret
      // santa exists for the event, a normal state exposed as `undefined`.
      select: d => d.secretSanta ?? undefined,
    },
  );

  const rejection = data && isRejection(data) ? data : undefined;
  const secretSanta = data && !isRejection(data) ? data : undefined;

  return { secretSanta, rejection, loading: isLoading };
};
