import type { SecretSantaActions } from '../useSecretSantaActions';

import { Link2, Link2Off, UserPlus } from 'lucide-react';
import { useState } from 'react';

import { ShareLink } from '../../common/ShareLink';
import { Button } from '../../ui/button';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { InviteDialog } from './InviteDialog';

type InviteSectionProps = {
  title: string;
  /** Undefined when the organizer closed the link. */
  joinUrl?: string;
  justCreated: boolean;
  actions: SecretSantaActions;
};

/** For the organizer, until the draw: the link to share, or the emails of the others. */
export const InviteSection = ({ title, joinUrl, justCreated, actions }: InviteSectionProps) => {
  const [inviting, setInviting] = useState(false);
  const [closing, setClosing] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg">{justCreated ? "C'est prêt ! Invitez votre monde" : 'Inviter des participants'}</h2>
        <p className="mt-0.5 text-muted-foreground text-sm">
          {joinUrl
            ? 'Envoyez ce lien dans votre groupe : chacun rejoint le Secret Santa en un instant.'
            : "Le lien d'invitation est fermé : personne ne peut rejoindre le Secret Santa sans vous."}
        </p>
      </div>
      {joinUrl ? (
        <ShareLink url={joinUrl} text={`Participe au Secret Santa « ${title} » !`} />
      ) : (
        <Button
          variant="outline"
          className="sm:self-start"
          disabled={actions.isPending}
          onClick={() => void actions.setJoinLink(true)}
        >
          <Link2 />
          Ouvrir un nouveau lien
        </Button>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button variant="link" onClick={() => setInviting(true)}>
          <UserPlus />
          Ou les ajouter par email
        </Button>
        {joinUrl ? (
          <Button variant="link" disabled={actions.isPending} onClick={() => setClosing(true)}>
            <Link2Off />
            Fermer le lien
          </Button>
        ) : null}
      </div>
      <hr />

      {inviting ? <InviteDialog onClose={() => setInviting(false)} actions={actions} /> : null}
      <ConfirmDialog
        open={closing}
        onCancel={() => setClosing(false)}
        onConfirm={() => {
          setClosing(false);
          void actions.setJoinLink(false);
        }}
        title="Fermer le lien ?"
        text="Plus personne ne pourra rejoindre le Secret Santa avec ce lien. Ceux qui participent déjà restent. Vous pourrez ouvrir un nouveau lien, qu'il faudra envoyer à nouveau."
        confirmLabel="Fermer le lien"
      />
    </div>
  );
};
