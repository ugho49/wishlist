import type { EventId } from '@wishlist/common';

import { Link } from '@tanstack/react-router';
import { Gift, Hourglass } from 'lucide-react';
import { useState } from 'react';

import { EventAttendeeStatus } from '../../../gql';
import { useMarkDrawRevealed, useMySecretSantaDraw } from '../../../hooks';
import { Card } from '../../common/Card';
import { attendeeInitials, attendeeName, DRAWN_LEFT_MESSAGE } from '../../event/attendee-name';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { DrawReveal } from '../reveal/DrawReveal';
import { findFilledWishlist, type SecretSantaWishlist } from './secret-santa-wishlist';

type MyDrawCardProps = {
  eventId: EventId;
  eventTitle: string;
  started: boolean;
  /** The lists of the participants, to go straight to the one of the person drawn. */
  wishlists: SecretSantaWishlist[];
};

/** Who the current user gives to: hidden in the bauble until they open it. */
export const MyDrawCard = ({ eventId, eventTitle, started, wishlists }: MyDrawCardProps) => {
  const { mySecretSantaDraw: draw, revealed } = useMySecretSantaDraw(eventId, { drawn: started });
  const markRevealed = useMarkDrawRevealed(eventId);
  const [revealing, setRevealing] = useState(false);

  if (!started) {
    return (
      <Card asChild className="flex items-center gap-3">
        <section>
          <Hourglass className="size-6 shrink-0 text-gold" aria-hidden />
          <div>
            <h2 className="text-base">Le tirage n'est pas encore fait</h2>
            <p className="text-muted-foreground text-sm">Vous recevrez un message dès que vous saurez à qui offrir.</p>
          </div>
        </section>
      </Card>
    );
  }

  if (!draw) return null;

  const name = attendeeName(draw);
  const hasLeft = draw.status === EventAttendeeStatus.Left;
  const drawnWishlist = findFilledWishlist(wishlists, draw.user?.id);

  return (
    <section className="flex items-center gap-4 rounded-2xl bg-brand p-4 text-brand-foreground shadow-lifted sm:p-5">
      {revealed || hasLeft ? (
        <>
          <Avatar src={draw.user?.pictureUrl} className="size-14 text-lg">
            {attendeeInitials(draw)}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-brand-mist text-sm">Vous offrez à</p>
            <h2 className="truncate text-xl">{name}</h2>
            {hasLeft ? <p className="text-brand-mist text-sm">{DRAWN_LEFT_MESSAGE}</p> : null}
          </div>
          {drawnWishlist ? (
            <Button asChild variant="gold">
              <Link
                to="/wishlists/$wishlistId"
                params={{ wishlistId: drawnWishlist.id }}
                search={{ fromEvent: eventId }}
              >
                Voir sa liste
              </Link>
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <Gift className="size-8 shrink-0 text-gold" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg">Votre tirage vous attend</h2>
            <Button variant="gold" className="mt-2" onClick={() => setRevealing(true)}>
              Découvrir à qui j'offre
            </Button>
          </div>
        </>
      )}
      {revealing && !revealed ? (
        <DrawReveal
          displayName={name}
          eventTitle={eventTitle}
          pictureUrl={draw.user?.pictureUrl ?? undefined}
          onRevealed={() => {
            setRevealing(false);
            markRevealed();
          }}
          onLater={() => setRevealing(false)}
        />
      ) : null}
    </section>
  );
};
