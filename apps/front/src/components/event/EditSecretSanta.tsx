import type { EventDetail } from './event.types';

import { rejectionMessage } from '../../gql';
import { useSecretSanta } from '../../hooks/domain/useSecretSanta';
import { Loader } from '../common/Loader';
import { NoSecretSanta } from '../secret-santa/NoSecretSanta';
import { SecretSanta } from '../secret-santa/SecretSanta';
import { Alert } from '../ui/alert';

type EditSecretSantaProps = { event: EventDetail };

export const EditSecretSanta = ({ event }: EditSecretSantaProps) => {
  const { secretSanta, rejection, loading } = useSecretSanta(event.id);

  return (
    <div className="mt-2">
      <Loader loading={loading}>
        {rejection ? <Alert severity="error">{rejectionMessage(rejection)}</Alert> : null}
        {secretSanta ? <SecretSanta event={event} secretSanta={secretSanta} /> : null}
        {!rejection && !secretSanta ? <NoSecretSanta eventId={event.id} /> : null}
      </Loader>
    </div>
  );
};
