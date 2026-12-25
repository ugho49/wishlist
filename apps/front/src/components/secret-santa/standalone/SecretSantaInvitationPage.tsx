import { useNavigate, useSearch } from '@tanstack/react-router';

import { BusinessRuleCode, isRejection, useJoinSecretSantaMutation, useSecretSantaInvitationQuery } from '../../../gql';
import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { useResumeAfterSignIn } from '../../../hooks/useResumeAfterSignIn';
import { useSettle } from '../../../hooks/useSettle';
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
  const settle = useSettle();
  const { data, isLoading } = useSecretSantaInvitationQuery({ token }, { select: d => d.secretSantaInvitation });
  const invitation = data && !isRejection(data) ? data : undefined;

  const { mutateAsync, isPending } = useJoinSecretSantaMutation({
    onSuccess: ({ joinSecretSanta: result }) => {
      if (result.__typename !== 'BusinessRuleRejection' || result.code !== BusinessRuleCode.EmailNotVerified) return;
      // Their address has its own invitation: only its owner can take that place
      const invitationUrl = `/secret-santas/join/${token}`;
      void navigate({
        to: '/verify-email',
        search: { redirectUrl: `${invitationUrl}?join=true`, laterUrl: invitationUrl },
        replace: true,
      });
    },
  });

  const join = async () => {
    const joined = await settle(mutateAsync({ token }), {
      success: 'Vous participez au Secret Santa 🎅',
      messages: { [BusinessRuleCode.SecretSantaAlreadyStarted]: 'Trop tard, le tirage est déjà fait' },
    });
    if (!joined) return;

    void navigate({ to: '/secret-santas/$eventId', params: { eventId: joined.eventId }, replace: true });
  };

  useResumeAfterSignIn(joinRequested === true, () => void join());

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
