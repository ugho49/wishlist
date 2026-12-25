import type { LucideIcon } from 'lucide-react';
import type { ReservedItem } from './reserved-items-purchase';

import { useNavigate } from '@tanstack/react-router';
import { FeatureFlags } from '@wishlist/common';
import { CalendarDays, ExternalLink, List } from 'lucide-react';
import { DateTime } from 'luxon';

import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { Button } from '../ui/button';
import { Checkbox, ChoiceLabel } from '../ui/choice';
import { Dialog } from '../ui/dialog';
import { AnonymousReservationsHint } from './AnonymousReserver';
import { ItemPicture } from './ItemPicture';
import { isPurchased } from './reserved-items-purchase';
import { TakerRow } from './TakerRow';

const SECTION_LABEL = 'mt-5 mb-1 font-semibold text-sm';

const formatTakenAt = (takenAt: string) => DateTime.fromISO(takenAt).setLocale('fr').toFormat("d MMMM yyyy 'à' HH:mm");

const formatDay = (isoDate: string) => DateTime.fromISO(isoDate).setLocale('fr').toFormat('d MMMM yyyy');

const takerStatus = (params: { taker: ReservedItem['takers'][number]; isFirst: boolean }) => {
  const { taker, isFirst } = params;
  const reserved = `${isFirst ? 'Réservé' : 'Participé'} le ${formatTakenAt(taker.takenAt)}`;
  return taker.purchasedAt ? `${reserved} · acheté le ${formatDay(taker.purchasedAt)}` : reserved;
};

const formatEventDate = (eventDate: string) =>
  DateTime.fromISO(eventDate).setLocale('fr').toLocaleString(DateTime.DATE_MED);

type DestinationProps = {
  icon: LucideIcon;
  label: string;
  onOpen: () => void;
};

const Destination = ({ icon: Icon, label, onOpen }: DestinationProps) => (
  <Button variant="secondary" className="h-10 min-w-0 max-w-full shrink rounded-full px-3.5" onClick={onOpen}>
    <Icon />
    <span className="truncate">{label}</span>
  </Button>
);

type WishlistDestinationProps = {
  item: ReservedItem;
  onClose: () => void;
};

/** A gift can be reserved through a public link: the list then opens with this link, as long as it is not closed. */
const WishlistDestination = ({ item, onClose }: WishlistDestinationProps) => {
  const navigate = useNavigate();
  const { wishlistId, wishlistTitle, hasWishlistAccess, wishlistPublicToken } = item;

  if (!hasWishlistAccess && !wishlistPublicToken) {
    return (
      <p className="inline-flex items-center gap-2 text-muted-foreground text-sm">
        <List aria-hidden className="size-4 shrink-0" />
        {wishlistTitle} (cette liste n'est plus partagée)
      </p>
    );
  }

  const openWishlist = () => {
    onClose();
    void (hasWishlistAccess || !wishlistPublicToken
      ? navigate({ to: '/wishlists/$wishlistId', params: { wishlistId } })
      : navigate({ to: '/lists/$token', params: { token: wishlistPublicToken } }));
  };

  return <Destination icon={List} label={wishlistTitle} onOpen={openWishlist} />;
};

type EventDestinationProps = {
  event: ReservedItem['events'][number];
  onClose: () => void;
};

const EventDestination = ({ event, onClose }: EventDestinationProps) => {
  const navigate = useNavigate();
  const openEvent = () => {
    onClose();
    void navigate({ to: '/events/$eventId', params: { eventId: event.id } });
  };

  return (
    <Destination
      icon={CalendarDays}
      label={`${event.title} · ${formatEventDate(event.eventDate)}`}
      onOpen={openEvent}
    />
  );
};

export type ReservedItemDetailsDialogProps = {
  item: ReservedItem | undefined;
  onClose: () => void;
  onPurchasedChange: (purchased: boolean) => void;
};

export const ReservedItemDetailsDialog = ({ item, onClose, onPurchasedChange }: ReservedItemDetailsDialogProps) => {
  const hideReservedByEnabled = useFeatureFlag(FeatureFlags.HIDE_RESERVED_BY_WHEN_SECRET_SANTA_IS_ON);
  const hasAnonymousTaker = hideReservedByEnabled && (item?.takers.some(taker => taker.isAnonymous) ?? false);

  if (!item) return null;

  return (
    <Dialog
      open
      onClose={onClose}
      title={item.name}
      description={`Pour ${item.ownerFirstName} ${item.ownerLastName}`}
      footer={
        item.url ? (
          <Button asChild fullWidth>
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              Voir le produit
              <ExternalLink />
            </a>
          </Button>
        ) : undefined
      }
    >
      {item.pictureUrl && (
        <ItemPicture
          src={item.pictureUrl}
          className="h-56 w-full bg-none sm:h-72"
          imageClassName="w-auto max-w-full rounded-2xl object-contain"
        />
      )}
      <ChoiceLabel
        className="mt-3 rounded-xl bg-muted px-4 py-2.5 font-medium"
        control={
          <Checkbox checked={isPurchased(item)} onCheckedChange={checked => onPurchasedChange(checked === true)} />
        }
      >
        {item.purchasedAt ? `Acheté le ${formatDay(item.purchasedAt)}` : "Je l'ai acheté"}
      </ChoiceLabel>
      <div className="mt-3 flex flex-wrap gap-2">
        <WishlistDestination item={item} onClose={onClose} />
        {item.events.map(event => (
          <EventDestination key={event.id} event={event} onClose={onClose} />
        ))}
      </div>
      {item.description && (
        <>
          <h3 className={SECTION_LABEL}>Description</h3>
          <p className="wrap-anywhere text-muted-foreground text-sm leading-relaxed">{item.description}</p>
        </>
      )}
      <h3 className={SECTION_LABEL}>Participants</h3>
      <ul>
        {item.takers.map((taker, index) => (
          <TakerRow
            key={taker.userId ?? `anonymous-${taker.takenAt}-${index}`}
            taker={taker}
            showAsAnonymous={hideReservedByEnabled && taker.isAnonymous}
            detail={takerStatus({ taker, isFirst: index === 0 })}
          />
        ))}
      </ul>
      {hasAnonymousTaker ? <AnonymousReservationsHint /> : null}
    </Dialog>
  );
};
