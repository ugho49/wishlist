import { FeatureFlags } from '@wishlist/common';
import { DateTime } from 'luxon';

import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { Dialog } from '../ui/dialog';
import { AnonymousReservationsHint } from './AnonymousReserver';
import { TakerRow } from './TakerRow';

export type ItemTakerDetails = {
  /** Null when the reserver is anonymous. */
  id: string | null;
  firstName?: string | null;
  lastName?: string | null;
  pictureUrl?: string | null;
  takenAt: string;
  isAnonymous: boolean;
};

export type ItemTakersDialogProps = {
  open: boolean;
  handleClose: () => void;
  itemName: string;
  takers: ItemTakerDetails[];
};

const formatTakenAt = (takenAt: string) => DateTime.fromISO(takenAt).setLocale('fr').toFormat("d MMMM yyyy 'à' HH:mm");

export const ItemTakersDialog = ({ open, handleClose, itemName, takers }: ItemTakersDialogProps) => {
  const hideReservedByEnabled = useFeatureFlag(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);
  const hasAnonymousTaker = hideReservedByEnabled && takers.some(taker => taker.isAnonymous);
  const sortedTakers = [...takers].sort(
    (a, b) => DateTime.fromISO(a.takenAt).toMillis() - DateTime.fromISO(b.takenAt).toMillis(),
  );

  return (
    <Dialog open={open} onClose={handleClose} size="sm" title="Réservations" description={itemName}>
      <ul>
        {sortedTakers.map((taker, index) => (
          <TakerRow
            key={taker.id ?? `anonymous-${taker.takenAt}-${index}`}
            taker={taker}
            showAsAnonymous={hideReservedByEnabled && taker.isAnonymous}
            detail={`${index === 0 ? 'Réservé' : 'Participé'} le ${formatTakenAt(taker.takenAt)}`}
          />
        ))}
      </ul>
      {hasAnonymousTaker ? <AnonymousReservationsHint /> : null}
    </Dialog>
  );
};
