import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useEffect, useRef } from 'react';
import { match } from 'ts-pattern';

import {
  BusinessRuleCode,
  isRejection,
  rejectionMessage,
  rejectionPattern,
  useJoinSecretSantaMutation,
  useSecretSantaInvitationQuery,
} from '../../../gql';
import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { useToast } from '../../../hooks/useToast';
import { isPastDay } from '../../../utils/date.utils';
import { Genie } from '../../common/Genie';
import { PublicPage } from '../../common/PublicPage';
import { RouterLink } from '../../common/RouterLink';
import { SEO } from '../../SEO';
import { Button } from '../../ui/button';
import { Spinner } from '../../ui/feedback';
import { LinkNotFound } from './LinkNotFound';
import { OrganizerNote } from './OrganizerNote';
import { SecretSantaFacts } from './SecretSantaFacts';

/** What the join link opens. Without an account, signing up brings back here with `join`, which joins right away. */
export const SecretSantaInvitationPage = ({ token }: { token: string }) => {
  const { join: joinRequested } = useSearch({ from: '/secret-santas/join/$token' });
  const navigate = useNavigate();
  const isSignedIn = useIsSignedIn();
  const { addToast } = useToast();
  const joinedRef = useRef(false);
  const { data, isLoading } = useSecretSantaInvitationQuery({ token }, { select: d => d.secretSantaInvitation });
  const invitation = data && !isRejection(data) ? data : undefined;

  const { mutateAsync, isPending } = useJoinSecretSantaMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const join = useCallback(async () => {
    const res = await mutateAsync({ token });
    match(res.joinSecretSanta)
      .with({ __typename: 'JoinSecretSantaOutput' }, ({ eventId }) => {
        addToast({ message: 'Vous participez au Secret Santa 🎅', variant: 'success' });
        void navigate({ to: '/secret-santas/$eventId', params: { eventId }, replace: true });
      })
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.SecretSantaAlreadyStarted }, () =>
        addToast({ message: 'Trop tard, le tirage est déjà fait', variant: 'warning' }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  }, [mutateAsync, token, addToast, navigate]);

  useEffect(() => {
    if (!joinRequested || !isSignedIn || joinedRef.current) return;
    joinedRef.current = true;
    void join();
  }, [joinRequested, isSignedIn, join]);

  const redirectUrl = `/secret-santas/join/${token}?join=true`;

  if (isLoading) {
    return (
      <PublicPage className="flex items-center justify-center">
        <Spinner />
      </PublicPage>
    );
  }

  if (!invitation) {
    return (
      <PublicPage>
        <LinkNotFound text="Demandez un nouveau lien à la personne qui organise le Secret Santa." />
      </PublicPage>
    );
  }

  return (
    <PublicPage>
      <SEO title={invitation.title} description="Vous êtes invité à participer à un Secret Santa." />
      <div className="flex animate-fade-in-up flex-col items-center gap-5 text-center">
        <Genie variant="santa" size={150} floating grounded eager />
        <div>
          <p className="text-muted-foreground">{invitation.organizerFirstName} vous invite au Secret Santa</p>
          <h1 className="mt-1 text-3xl leading-tight">{invitation.title}</h1>
        </div>
        <SecretSantaFacts
          eventDate={invitation.eventDate}
          budget={invitation.budget}
          participantsCount={invitation.participantsCount}
          className="justify-center"
        />
        {invitation.description ? (
          <div className="w-full text-left">
            <OrganizerNote note={invitation.description} />
          </div>
        ) : null}

        {invitation.canJoin ? (
          <>
            <p className="max-w-sm text-muted-foreground text-sm">
              Le jour du tirage, vous découvrez à qui offrir un cadeau. Quelqu'un d'autre aura tiré votre nom.
            </p>
            <Button
              size="lg"
              fullWidth
              loading={isPending}
              onClick={() => (isSignedIn ? void join() : void navigate({ to: '/register', search: { redirectUrl } }))}
            >
              Je participe
            </Button>
            {isSignedIn ? null : (
              <p className="text-muted-foreground text-sm">
                Déjà inscrit ?{' '}
                <RouterLink to="/login" search={{ redirectUrl }}>
                  Se connecter
                </RouterLink>
              </p>
            )}
          </>
        ) : (
          <p className="w-full rounded-2xl bg-muted px-4 py-3 text-muted-foreground text-sm">
            {isPastDay(invitation.eventDate)
              ? "La date de l'échange est passée, on ne peut plus rejoindre ce Secret Santa."
              : 'Le tirage est déjà fait, on ne peut plus rejoindre ce Secret Santa. Si vous y participez, votre tirage est dans vos emails.'}
          </p>
        )}
      </div>
    </PublicPage>
  );
};
