import type { EventId } from '@wishlist/common';

import { rejectionMessage } from '../../../gql';
import { useSecretSanta } from '../../../hooks/domain/useSecretSanta';
import { AdminEmptyState } from '../../admin/AdminEmptyState';
import { AdminSection } from '../../admin/AdminSection';
import { Loader } from '../../common/Loader';
import { Alert } from '../../ui/alert';
import { AdminSecretSanta } from './AdminSecretSanta';

/** The Secret Santa of an event, on its admin page: loaded when the tab is opened. */
export const AdminSecretSantaTab = ({ eventId }: { eventId: EventId }) => {
  const { secretSanta, rejection, loading } = useSecretSanta(eventId);

  if (rejection) return <Alert severity="error">{rejectionMessage(rejection)}</Alert>;

  return (
    <Loader loading={loading}>
      {secretSanta ? (
        <AdminSecretSanta eventId={eventId} secretSanta={secretSanta} />
      ) : (
        <AdminSection>
          <AdminEmptyState title="Pas de Secret Santa" description="Il n'y a pas de Secret Santa pour cet évènement." />
        </AdminSection>
      )}
    </Loader>
  );
};
