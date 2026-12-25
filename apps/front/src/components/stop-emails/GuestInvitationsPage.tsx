import { DateTime } from 'luxon';
import { useState } from 'react';

import { isRejection, rejectionMessage, useEraseGuestMutation, useGuestInvitationsQuery } from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { Genie } from '../common/Genie';
import { PublicPage } from '../common/PublicPage';
import { SEO } from '../SEO';
import { LinkNotFound } from '../secret-santa/standalone/LinkNotFound';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { Spinner } from '../ui/feedback';

/**
 * Where someone invited without an account takes their address back, from the foot of their emails. Asks before it
 * acts: some mailboxes open the links by themselves.
 */
export const GuestInvitationsPage = ({ token }: { token: string }) => {
  const settle = useSettle();
  const [erased, setErased] = useState(false);
  const { data, isLoading } = useGuestInvitationsQuery({ token }, { select: d => d.guestInvitations });
  const { mutateAsync: eraseGuest, isPending } = useEraseGuestMutation();

  const erase = async () => {
    if (await settle(eraseGuest({ token }))) setErased(true);
  };

  if (isLoading || !data) {
    return (
      <PublicPage className="flex items-center justify-center">
        <Spinner />
      </PublicPage>
    );
  }

  if (erased) {
    return (
      <PublicPage>
        <SEO title="Adresse effacée" />
        <div className="flex animate-fade-in-up flex-col items-center gap-4 pt-6 text-center" role="status">
          <Genie variant="hello" size={150} eager />
          <h1 className="text-2xl">Votre adresse est effacée</h1>
          <p className="max-w-sm text-muted-foreground">
            Vous ne recevrez plus de mails pour ces invitations. Vous pouvez fermer cette page.
          </p>
        </div>
      </PublicPage>
    );
  }

  if (isRejection(data)) {
    return (
      <PublicPage>
        <SEO title="Ne plus recevoir ces mails" />
        {data.__typename === 'BusinessRuleRejection' ? (
          <Alert severity="warning">{rejectionMessage(data)}</Alert>
        ) : (
          <LinkNotFound text="Votre adresse a déjà été effacée, ou vous avez créé un compte avec : dans ce cas, vos mails se règlent depuis votre profil." />
        )}
      </PublicPage>
    );
  }

  const { invitations } = data;

  return (
    <PublicPage>
      <SEO title="Ne plus recevoir ces mails" />
      <h1 className="text-3xl leading-tight">Ne plus recevoir ces mails&nbsp;?</h1>
      <p className="mt-3 text-muted-foreground">
        Quelqu'un a saisi votre adresse pour vous inviter{' '}
        {invitations.length > 1 ? 'à ces évènements :' : 'à cet évènement :'}
      </p>
      <ul className="mt-4 divide-y rounded-2xl border bg-card px-4">
        {invitations.map(({ eventTitle, eventDate }) => (
          <li key={`${eventDate}-${eventTitle}`} className="py-3">
            <p className="break-words font-semibold">{eventTitle}</p>
            <p className="text-muted-foreground text-sm">
              {DateTime.fromISO(eventDate).toLocaleString(DateTime.DATE_FULL)}
            </p>
          </li>
        ))}
      </ul>
      {invitations.some(({ hasRunningDraw }) => hasRunningDraw) ? (
        <Alert severity="warning" className="mt-4">
          Vous participez à un tirage au sort : vous ne pourrez plus voir à qui vous offrez un cadeau, et la personne
          qui a tiré votre nom ne saura plus à qui offrir le sien. Prévenez l'organisateur.
        </Alert>
      ) : null}
      <p className="mt-4 text-muted-foreground">
        Wishlist effacera votre adresse et votre nom, et ne vous écrira plus à ce sujet. Un organisateur pourra toujours
        vous inviter à nouveau.
      </p>
      <Button
        variant="destructive"
        size="lg"
        className="mt-6 w-full sm:w-auto"
        loading={isPending}
        onClick={() => void erase()}
      >
        Effacer mon adresse
      </Button>
    </PublicPage>
  );
};
