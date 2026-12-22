import type { EventId } from '@wishlist/common';

import { Gift, Hourglass } from 'lucide-react';
import { useState } from 'react';

import { useMySecretSantaDraw, useSecretSantaDrawReveal } from '../../../hooks';
import { SecretSantaBaubleScratch } from '../../event/SecretSantaBaubleScratch';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { participantInitials, participantName } from './secret-santa-participant';

type MyDrawCardProps = {
  eventId: EventId;
  eventTitle: string;
  started: boolean;
};

/** Who the current user gives to: hidden under the bauble until they scratch it. */
export const MyDrawCard = ({ eventId, eventTitle, started }: MyDrawCardProps) => {
  const { mySecretSantaDraw: draw, revealed } = useMySecretSantaDraw(eventId);
  const { isRevealed, markRevealed } = useSecretSantaDrawReveal(eventId, revealed);
  const [scratching, setScratching] = useState(false);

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

  return (
    <section className="flex items-center gap-4 rounded-2xl bg-brand p-4 text-brand-foreground shadow-lifted sm:p-5">
      {isRevealed ? (
        <>
          <Avatar src={draw.user?.pictureUrl} className="size-14 text-lg">
            {participantInitials(draw)}
          </Avatar>
          <div className="min-w-0">
            <p className="text-brand-mist text-sm">Vous offrez à</p>
            <h2 className="truncate text-xl">{name}</h2>
          </div>
        </>
      ) : (
        <>
          <Gift className="size-8 shrink-0 text-gold" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg">Votre tirage vous attend</h2>
            <Button variant="gold" className="mt-2" onClick={() => setScratching(true)}>
              Découvrir à qui j'offre
            </Button>
          </div>
        </>
      )}
      {scratching && !isRevealed ? (
        <SecretSantaBaubleScratch
          displayName={name}
          eventTitle={eventTitle}
          pictureUrl={draw.user?.pictureUrl ?? undefined}
          onRevealed={() => {
            setScratching(false);
            markRevealed();
          }}
        />
      ) : null}
    </section>
  );
};
