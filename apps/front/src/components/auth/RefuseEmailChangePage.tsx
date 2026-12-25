import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { CircleCheck, CircleX, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { match } from 'ts-pattern';

import { resetAuthState } from '../../core/store/features/authSlice';
import { BusinessRuleCode, rejectionMessage, rejectionPattern, useAuthRefuseEmailChangeMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { errorMessage } from '../../utils/user-facing-error';
import { Button } from '../ui/button';
import { StatusScreen } from './StatusScreen';

type RefuseEmailChangePageProps = {
  token: string;
};

/** Asks before it acts: a mail client that opens the links by itself must not close every session. */
export const RefuseEmailChangePage = ({ token }: RefuseEmailChangePageProps) => {
  const { addToast } = useToast();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [outcome, setOutcome] = useState<'refused' | 'too-late' | undefined>(token ? undefined : 'too-late');

  const { mutateAsync: refuseEmailChange, isPending } = useAuthRefuseEmailChangeMutation();

  const refuse = async () => {
    try {
      const res = await refuseEmailChange({ input: { token } });
      match(res.refuseEmailChange)
        .with({ __typename: 'VoidOutput' }, () => {
          // The session of this browser is closed too, and the password page is only for people signed out
          dispatch(resetAuthState());
          queryClient.clear();
          setOutcome('refused');
        })
        .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.InvalidVerificationLink }, () =>
          setOutcome('too-late'),
        )
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    } catch (error) {
      addToast({ message: errorMessage(error), variant: 'error' });
    }
  };

  if (outcome === 'refused') {
    return (
      <StatusScreen
        icon={<CircleCheck aria-hidden className="size-14 text-success" />}
        title="Le changement est annulé"
        action={
          <Button asChild fullWidth size="lg" className="mt-2">
            <Link to="/forgot-password">Choisir un nouveau mot de passe</Link>
          </Button>
        }
      >
        <p>Votre adresse reste la même, et tous vos appareils ont été déconnectés.</p>
        <p>
          Choisissez vite un nouveau mot de passe : la personne qui a demandé ce changement connaît peut-être l'ancien.
        </p>
      </StatusScreen>
    );
  }

  if (outcome === 'too-late') {
    return (
      <StatusScreen
        icon={<CircleX aria-hidden className="size-14 text-destructive" />}
        title="Ce lien n'est plus valable"
        action={
          <Button asChild fullWidth size="lg" className="mt-2">
            <Link to="/">Retour à l'accueil</Link>
          </Button>
        }
      >
        <p>Le changement a déjà été annulé, confirmé, ou sa demande a expiré.</p>
        <p>
          Si votre adresse a changé sans votre accord, écrivez-nous à{' '}
          <a href="mailto:contact@wishlistapp.fr" className="text-foreground underline">
            contact@wishlistapp.fr
          </a>{' '}
          pour récupérer votre compte.
        </p>
      </StatusScreen>
    );
  }

  return (
    <StatusScreen
      icon={<ShieldAlert aria-hidden className="size-14 text-destructive" />}
      title="Annuler le changement d'adresse ?"
      action={
        <Button fullWidth size="lg" className="mt-2" loading={isPending} onClick={() => void refuse()}>
          Annuler le changement
        </Button>
      }
    >
      <p>Votre compte gardera son adresse actuelle, et tous vos appareils seront déconnectés.</p>
      <p>Si c'est vous qui changez d'adresse, fermez simplement cette page.</p>
    </StatusScreen>
  );
};
