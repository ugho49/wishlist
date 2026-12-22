import type { PublicItemFragment } from '../../../gql';

import { Link } from '@tanstack/react-router';

import { Button } from '../../ui/button';
import { Dialog } from '../../ui/dialog';

export type ReserveSignUpDialogProps = {
  item: PublicItemFragment | undefined;
  /** Whether the owners of the list will not see who offers what. */
  isSurprise: boolean;
  redirectUrl: string;
  onClose: () => void;
};

/** Says why an account is needed before asking for it. The reservation is made on return. */
export const ReserveSignUpDialog = ({ item, isSurprise, redirectUrl, onClose }: ReserveSignUpDialogProps) => (
  <Dialog
    open={item !== undefined}
    onClose={onClose}
    size="sm"
    title={`Offrir « ${item?.name ?? ''} »`}
    footer={
      <div className="flex w-full flex-col gap-2">
        <Button asChild size="lg" fullWidth>
          <Link to="/register" search={{ redirectUrl }}>
            Créer mon compte gratuit
          </Link>
        </Button>
        <Button asChild variant="ghost" fullWidth>
          <Link to="/login" search={{ redirectUrl }}>
            J'ai déjà un compte
          </Link>
        </Button>
      </div>
    }
  >
    <p className="text-muted-foreground leading-relaxed">
      Votre compte garde le cadeau à votre nom : personne d'autre ne l'offrira, et vous pourrez changer d'avis.{' '}
      {isSurprise
        ? 'La surprise reste entière, la personne gâtée ne verra rien.'
        : "Seules les personnes gâtées sauront que c'est vous, pas les autres invités."}
    </p>
  </Dialog>
);
