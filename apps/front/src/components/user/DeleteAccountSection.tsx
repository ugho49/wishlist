import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { useCurrentUser } from '../../hooks/useCurrentUser';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Button } from '../ui/button';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { identityProofOf } from './identity-proof';

export const DeleteAccountSection = () => {
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const proof = identityProofOf(user);

  return (
    <Loader loading={!user}>
      <Subtitle>Supprimer mon compte</Subtitle>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {proof
          ? 'Efface votre compte, vos listes, vos photos et vos réservations.'
          : "Il faut un mot de passe pour supprimer votre compte, et il n'en a pas encore. Déconnectez-vous, choisissez-en un avec « Mot de passe oublié ? », puis revenez ici."}
      </p>

      {proof ? (
        <>
          <Button variant="destructive-outline" className="mt-4 w-full sm:w-auto" onClick={() => setOpen(true)}>
            <Trash2 />
            Supprimer mon compte
          </Button>
          {/* A new one each time: a password typed then given up is forgotten */}
          {open ? <DeleteAccountDialog open proof={proof} onClose={() => setOpen(false)} /> : null}
        </>
      ) : null}
    </Loader>
  );
};
