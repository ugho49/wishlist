import type { EventId } from '@wishlist/common';

import { Link } from '@tanstack/react-router';
import { Gift, Hourglass } from 'lucide-react';
import { useState } from 'react';

import { useMySecretSantaDraw, useSecretSantaDrawReveal } from '../../../hooks';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { DrawReveal } from '../reveal/DrawReveal';
import { participantInitials, participantName } from './secret-santa-participant';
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
  const { mySecretSantaDraw: draw, revealed } = useMySecretSantaDraw(eventId);
  const { isRevealed, markRevealed } = useSecretSantaDrawReveal(eventId, revealed);
  const [revealing, setRevealing] = useState(false);

  if (!started) {
    return (
      <section className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft">
        <Hourglass className="size-6 shrink-0 text-gold" aria-hidden />
        <div>
          <h2 className="text-base">Le tirage n'est pas encore fait</h2>
          <p className="text-muted-foreground text-sm">Vous recevrez un message dès que vous saurez à qui offrir.</p>
        </div>
      </section>
    );
  }

  if (!draw) return null;

  const name = participantName(draw);
  const drawnWishlist = findFilledWishlist(wishlists, draw.user?.id);

  return (
    <section className="flex items-center gap-4 rounded-2xl bg-brand p-4 text-brand-foreground shadow-lifted sm:p-5">
      {isRevealed ? (
        <>
          <Avatar src={draw.user?.pictureUrl} className="size-14 text-lg">
            {participantInitials(draw)}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-brand-mist text-sm">Vous offrez à</p>
            <h2 className="truncate text-xl">{name}</h2>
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
      {revealing && !isRevealed ? (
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
