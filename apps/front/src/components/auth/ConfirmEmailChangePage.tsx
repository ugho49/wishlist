import type { PropsWithChildren, ReactNode } from 'react';

import { Link, useNavigate } from '@tanstack/react-router';
import { CircleCheck, CircleX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { match } from 'ts-pattern';

import { rejectionPattern, useAuthConfirmEmailChangeMutation } from '../../gql';
import { Card } from '../common/Card';
import { Button } from '../ui/button';
import { Spinner } from '../ui/feedback';

type StatusScreenProps = PropsWithChildren<{
  icon: ReactNode;
  title: string;
  withProfileLink?: boolean;
}>;

const StatusScreen = ({ icon, title, withProfileLink = false, children }: StatusScreenProps) => (
  <main className="flex min-h-dvh items-center justify-center p-4">
    <Card className="flex max-w-md flex-col items-center gap-4 p-6 text-center md:p-8">
      {icon}
      <h1 className="text-2xl leading-tight">{title}</h1>
      <div className="flex w-full flex-col gap-2 break-words text-muted-foreground text-sm leading-relaxed">
        {children}
      </div>
      {withProfileLink ? (
        <Button asChild fullWidth size="lg" className="mt-2">
          <Link to="/user/profile">Retour au profil</Link>
        </Button>
      ) : null}
    </Card>
  </main>
);

type ConfirmEmailChangePageProps = {
  email: string;
  token: string;
};

export const ConfirmEmailChangePage = (props: ConfirmEmailChangePageProps) => {
  const { email, token } = props;
  const [error, setError] = useState<boolean>(false);
  const [redirectTimeoutInSeconds, setRedirectTimeoutInSeconds] = useState<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const navigate = useNavigate();

  const { mutateAsync: confirmEmailChange, isPending } = useAuthConfirmEmailChangeMutation({
    onError: () => setError(true),
  });

  useEffect(() => {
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

    const confirm = async () => {
      const res = await confirmEmailChange({ input: { newEmail: email, token } });
      match(res.confirmEmailChange)
        .with({ __typename: 'VoidOutput' }, () => onSuccess())
        .with(rejectionPattern, () => setError(true))
        .exhaustive();
    };

    if (email && token) {
      void confirm();
    } else {
      setError(true);
    }
  }, [email, token, confirmEmailChange, navigate]);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  if (error) {
    return (
      <StatusScreen
        icon={<CircleX aria-hidden className="size-14 text-destructive" />}
        title="Cette URL n'est pas valide"
        withProfileLink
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
      withProfileLink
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
