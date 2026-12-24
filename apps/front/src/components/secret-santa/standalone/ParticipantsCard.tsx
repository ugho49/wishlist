import type { SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaUserItem } from '../secret-santa.types';
import type { StandaloneSecretSantaActions } from './useStandaloneSecretSantaActions';

import { EllipsisVertical, UserMinus, UserPlus, UserX } from 'lucide-react';
import { useState } from 'react';

import { ShareLink } from '../../common/ShareLink';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../ui/dropdown-menu';
import { ExclusionsDialog } from './ExclusionsDialog';
import { InviteDialog } from './InviteDialog';
import { participantInitials, participantName } from './secret-santa-participant';

type ParticipantsCardProps = {
  users: SecretSantaUserItem[];
  title: string;
  /** Undefined once nobody can join anymore. */
  joinUrl?: string;
  justCreated: boolean;
  /** Undefined for a participant, who only reads. */
  actions?: StandaloneSecretSantaActions;
};

const exclusionsLabel = (user: SecretSantaUserItem, users: SecretSantaUserItem[]) => {
  const names = users.filter(({ id }) => user.exclusions.includes(id)).map(({ attendee }) => participantName(attendee));
  return names.length > 0 ? `Ne tirera pas ${names.join(', ')}` : undefined;
};

/** Who takes part, and how to bring the others in: the link to share, or their emails. */
export const ParticipantsCard = ({ users, title, joinUrl, justCreated, actions }: ParticipantsCardProps) => {
  const [inviting, setInviting] = useState(false);
  const [excludingId, setExcludingId] = useState<SecretSantaUserId>();
  const [removing, setRemoving] = useState<SecretSantaUserItem>();
  const editable = actions !== undefined && joinUrl !== undefined;
  const excluding = users.find(({ id }) => id === excludingId);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5">
      {joinUrl ? (
        <div className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg">{justCreated ? "C'est prêt ! Invitez votre monde" : 'Inviter des participants'}</h2>
            <p className="mt-0.5 text-muted-foreground text-sm">
              Envoyez ce lien dans votre groupe : chacun rejoint le Secret Santa en un instant.
            </p>
          </div>
          <ShareLink url={joinUrl} text={`Participe au Secret Santa « ${title} » !`} />
          {editable ? (
            <Button variant="link" className="self-start" onClick={() => setInviting(true)}>
              <UserPlus />
              Ou les ajouter par email
            </Button>
          ) : null}
          <hr />
        </div>
      ) : null}

      <h2 className="text-lg">
        Participants <span className="text-muted-foreground">{users.length}</span>
      </h2>
      {users.length === 0 ? (
        <p className="text-muted-foreground text-sm">Personne pour l'instant.</p>
      ) : (
        <ul className="-my-2 divide-y">
          {users.map(user => {
            const { attendee } = user;
            const name = participantName(attendee);
            const detail =
              (editable ? exclusionsLabel(user, users) : undefined) ??
              (attendee.user ? undefined : 'Tirage par email, sans compte');

            return (
              <li key={user.id} className="flex min-h-15 items-center gap-3 py-2">
                <Avatar src={attendee.user?.pictureUrl}>{participantInitials(attendee)}</Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">{name}</p>
                  {detail ? <p className="truncate text-muted-foreground text-xs">{detail}</p> : null}
                </div>
                {editable ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="-mr-2" aria-label={`Options pour ${name}`}>
                        <EllipsisVertical />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem disabled={users.length < 2} onSelect={() => setExcludingId(user.id)}>
                        <UserX />
                        Choisir qui il ou elle ne doit pas tirer
                      </DropdownMenuItem>
                      <DropdownMenuItem destructive onSelect={() => setRemoving(user)}>
                        <UserMinus />
                        Retirer du Secret Santa
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {actions ? (
        <>
          {inviting ? <InviteDialog onClose={() => setInviting(false)} actions={actions} /> : null}
          {excluding ? (
            <ExclusionsDialog
              user={excluding}
              others={users.filter(({ id }) => id !== excluding.id)}
              onClose={() => setExcludingId(undefined)}
              actions={actions}
            />
          ) : null}
          <ConfirmDialog
            open={removing !== undefined}
            onCancel={() => setRemoving(undefined)}
            onConfirm={() => {
              if (removing) void actions.removeParticipant(removing.id);
              setRemoving(undefined);
            }}
            title="Retirer ce participant ?"
            text={removing ? `${participantName(removing.attendee)} ne participera plus au Secret Santa.` : ''}
            confirmLabel="Retirer"
            destructive
          />
        </>
      ) : null}
    </section>
  );
};
