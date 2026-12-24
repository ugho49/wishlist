import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { isRejection, useSecretSantaGuestDrawQuery } from '../../../gql';
import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { Genie } from '../../common/Genie';
import { PublicPage } from '../../common/PublicPage';
import { SecretSantaBaubleScratch } from '../../event/SecretSantaBaubleScratch';
import { SEO } from '../../SEO';
import { Button } from '../../ui/button';
import { Spinner } from '../../ui/feedback';
import { LinkNotFound } from './LinkNotFound';
import { OrganizerNote } from './OrganizerNote';
import { SecretSantaFacts } from './SecretSantaFacts';

/** The draw of a participant without an account, opened from the personal link of their email. */
export const SecretSantaGuestDrawPage = ({ token }: { token: string }) => {
  const isSignedIn = useIsSignedIn();
  const [revealed, setRevealed] = useState(false);
  const { data, isLoading } = useSecretSantaGuestDrawQuery({ token }, { select: d => d.secretSantaGuestDraw });
  const draw = data && !isRejection(data) ? data : undefined;

  if (isLoading) {
    return (
      <PublicPage className="flex items-center justify-center">
        <Spinner />
      </PublicPage>
    );
  }

  if (!draw) {
    return (
      <PublicPage>
        <LinkNotFound text="Le tirage a sans doute été refait : ouvrez le lien de votre dernier email." />
      </PublicPage>
    );
  }

  return (
    <PublicPage>
      <SEO title={draw.title} description="Votre tirage du Secret Santa." />
      {revealed ? null : (
        <SecretSantaBaubleScratch
          displayName={draw.drawnName}
          eventTitle={draw.title}
          onRevealed={() => setRevealed(true)}
        />
      )}
      <div className="flex flex-col items-center gap-5 text-center">
        <Genie variant="shh" size={150} eager />
        <div>
          <p className="text-muted-foreground">{draw.participantName}, vous offrez un cadeau à</p>
          <h1 className="mt-1 text-3xl leading-tight">{revealed ? draw.drawnName : '…'}</h1>
        </div>
        <SecretSantaFacts eventDate={draw.eventDate} budget={draw.budget} className="justify-center" />
        {draw.description ? (
          <div className="w-full text-left">
            <OrganizerNote note={draw.description} />
          </div>
        ) : null}
        <p className="text-muted-foreground text-sm">Gardez le secret, et cet email pour le retrouver.</p>

        {isSignedIn ? null : (
          <section className="mt-2 flex w-full flex-col items-center gap-3 rounded-2xl border bg-card p-5 shadow-soft">
            <h2 className="text-lg">Et vous, qu'est-ce qui vous ferait plaisir ?</h2>
            <p className="text-muted-foreground text-sm">
              Créez votre compte avec l'adresse où vous avez reçu cet email : votre liste vous attend dans le Secret
              Santa, et la personne qui a tiré votre nom y piochera une idée.
            </p>
            <Button asChild variant="secondary">
              <Link to="/register" search={{ redirectUrl: '/secret-santas' }}>
                Ajouter mes souhaits
              </Link>
            </Button>
          </section>
        )}
      </div>
    </PublicPage>
  );
};
