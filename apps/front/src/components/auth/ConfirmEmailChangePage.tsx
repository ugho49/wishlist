import type { PropsWithChildren, ReactNode } from 'react';

import { Link, useNavigate } from '@tanstack/react-router';
import { CircleCheck, CircleX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { match } from 'ts-pattern';

import { rejectionPattern, useAuthConfirmEmailChangeMutation } from '../../gql';
import { Card } from '../common/Card';
import { PageMain } from '../common/PageMain';
import { Button } from '../ui/button';
import { Spinner } from '../ui/feedback';

type StatusScreenProps = PropsWithChildren<{
  icon: ReactNode;
  title: string;
  action?: ReactNode;
}>;

const StatusScreen = ({ icon, title, action, children }: StatusScreenProps) => (
  <PageMain className="flex min-h-dvh items-center justify-center p-4">
    <Card className="flex max-w-md flex-col items-center gap-4 p-6 text-center md:p-8">
      {icon}
      <h1 className="text-2xl leading-tight">{title}</h1>
      <div className="flex w-full flex-col gap-2 break-words text-muted-foreground text-sm leading-relaxed">
        {children}
      </div>
      {action}
    </Card>
  </PageMain>
);

const PROFILE_LINK = (
  <Button asChild fullWidth size="lg" className="mt-2">
    <Link to="/user/profile">Retour au profil</Link>
  </Button>
);

type ConfirmEmailChangePageProps = {
  email: string;
  token: string;
};

export const ConfirmEmailChangePage = (props: ConfirmEmailChangePageProps) => {
  const { email, token } = props;
  const [failure, setFailure] = useState<'link' | 'connection'>();
  const [redirectTimeoutInSeconds, setRedirectTimeoutInSeconds] = useState<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navigate = useNavigate();

  const { mutateAsync: confirmEmailChange, isPending } = useAuthConfirmEmailChangeMutation();

  const confirm = useCallback(async () => {
    if (!email || !token) return setFailure('link');

    const onSuccess = () => {
      setRedirectTimeoutInSeconds(10);

      const interval = setInterval(() => {
        setRedirectTimeoutInSeconds(prev => {
          const newTimeout = prev - 1;
          if (newTimeout <= 0) {
            clearInterval(interval);
            return 0;
          }
          return newTimeout;
        });
      }, 1000);

      const timeout = setTimeout(() => {
        void navigate({ to: '/user/profile' });
      }, 10000);
      timeoutRef.current = timeout;
    };

    setFailure(undefined);
    try {
      const res = await confirmEmailChange({ input: { newEmail: email, token } });
      match(res.confirmEmailChange)
        .with({ __typename: 'VoidOutput' }, () => onSuccess())
        .with({ __typename: 'InternalErrorRejection' }, () => setFailure('connection'))
        .with(rejectionPattern, () => setFailure('link'))
        .exhaustive();
    } catch {
      setFailure('connection');
    }
  }, [email, token, confirmEmailChange, navigate]);

  useEffect(() => void confirm(), [confirm]);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  if (failure === 'connection') {
    return (
      <StatusScreen
        icon={<CircleX aria-hidden className="size-14 text-destructive" />}
        title="Connexion impossible"
        action={
          <Button size="lg" fullWidth onClick={() => void confirm()}>
            Réessayer
          </Button>
        }
      >
        <p>Vérifiez votre connexion à internet, puis réessayez. Votre lien est toujours valable.</p>
      </StatusScreen>
    );
  }

  if (failure === 'link') {
    return (
      <StatusScreen
        icon={<CircleX aria-hidden className="size-14 text-destructive" />}
        title="Cette URL n'est pas valide"
        action={PROFILE_LINK}
      >
        <p>
          Le lien de confirmation d'email n'est pas valide. Veuillez vérifier votre email ou demander un nouveau
          changement d'adresse.
        </p>
      </StatusScreen>
    );
  }

  if (isPending) {
    return (
      <StatusScreen icon={<Spinner className="size-14" />} title="Confirmation en cours...">
        <p>
          Nous confirmons votre changement d'adresse email vers <strong className="text-foreground">{email}</strong>
        </p>
      </StatusScreen>
    );
  }

  return (
    <StatusScreen
      icon={<CircleCheck aria-hidden className="size-14 text-success" />}
      title="Votre adresse email a été changée avec succès 🎉"
      action={PROFILE_LINK}
    >
      <p>
        Votre nouvelle adresse email est maintenant <strong className="text-foreground">{email}</strong>
      </p>
      <p>Vous pouvez maintenant vous connecter avec votre nouvelle adresse email.</p>
      {redirectTimeoutInSeconds > 0 ? (
        <p className="text-xs">
          Vous allez être automatiquement redirigé dans {redirectTimeoutInSeconds} seconde
          {redirectTimeoutInSeconds > 1 ? 's' : ''}.
        </p>
      ) : null}
    </StatusScreen>
  );
};
