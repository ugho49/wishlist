import type { SecretSantaUserId } from '@wishlist/common';
import type { SecretSantaUserItem } from './secret-santa.types';

import { Trash2, UserRoundPlus, UserRoundX } from 'lucide-react';
import { match } from 'ts-pattern';

import { EventAttendeeStatus } from '../../gql';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { ConfirmIconButton } from '../common/ConfirmIconButton';
import { attendeeName, LEFT_ATTENDEE_DETAIL } from '../event/attendee-name';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { ManageCardHeader, ManageCardSubtitle, ManageCardTitle } from './manage-parts';

const getExclusionLabel = (count: number) => {
  if (count === 0) return 'Exclure';
  return `${count} exclusion${count > 1 ? 's' : ''}`;
};

type SecretSantaParticipantsCardProps = {
  users: SecretSantaUserItem[];
  editable: boolean;
  canAdd: boolean;
  loading: boolean;
  onAdd: () => void;
  onManageExclusions: (id: SecretSantaUserId) => void;
  onRemove: (id: SecretSantaUserId) => void;
};

export const SecretSantaParticipantsCard = ({
  users,
  editable,
  canAdd,
  loading,
  onAdd,
  onManageExclusions,
  onRemove,
}: SecretSantaParticipantsCardProps) => (
  <Card asChild className="flex flex-col gap-4">
    <section aria-labelledby="secret-santa-participants-title">
      <ManageCardHeader>
        <div>
          <ManageCardTitle id="secret-santa-participants-title" count={users.length}>
            Participants
          </ManageCardTitle>
          <ManageCardSubtitle>
            Une exclusion empêche un participant de tirer quelqu'un (son conjoint par exemple).
          </ManageCardSubtitle>
        </div>
        {editable && (
          <Button variant="secondary" className="h-10 px-4" disabled={loading || !canAdd} onClick={onAdd}>
            <UserRoundPlus />
            Ajouter
          </Button>
        )}
      </ManageCardHeader>

      {users.length === 0 ? (
        <p className="px-2 py-6 text-center text-muted-foreground text-sm">
          Ajoutez au moins 2 participants parmi les invités de l'évènement.
        </p>
      ) : (
        <ul className="divide-y">
          {users.map(user => {
            const name = attendeeName(user.attendee);
            const isPending = user.attendee.status === EventAttendeeStatus.Invited;
            const exclusionsCount = user.exclusions.length;

            return (
              <li key={user.id} className="flex min-h-16 items-center gap-3 py-2">
                <Avatar src={user.attendee.user?.pictureUrl} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">{name}</p>
                  <p className={cn('truncate text-xs', isPending ? 'text-warning' : 'text-muted-foreground')}>
                    {match(user.attendee.status)
                      .with(EventAttendeeStatus.Joined, () => user.attendee.user?.email)
                      .with(EventAttendeeStatus.Invited, () => 'Invitation en attente')
                      .with(EventAttendeeStatus.Left, () => LEFT_ATTENDEE_DETAIL)
                      .exhaustive()}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {editable && users.length > 1 && (
                    <Button
                      variant="ghost"
                      aria-label={`Gérer les exclusions de ${name}`}
                      onClick={() => onManageExclusions(user.id)}
                      className={cn(
                        'h-10 min-w-10 gap-1.5 rounded-full px-3 text-muted-foreground',
                        exclusionsCount > 0 && 'bg-warning-soft text-warning hover:bg-warning-soft/70',
                      )}
                    >
                      <UserRoundX className="size-4.5" />
                      {exclusionsCount > 0 && <span className="sm:hidden">{exclusionsCount}</span>}
                      <span className="max-sm:hidden">{getExclusionLabel(exclusionsCount)}</span>
                    </Button>
                  )}
                  {!editable && exclusionsCount > 0 && (
                    <span className="font-medium text-warning text-xs">{getExclusionLabel(exclusionsCount)}</span>
                  )}
                  {editable && (
                    <ConfirmIconButton
                      confirmTitle="Retirer ce participant ?"
                      aria-label={`Retirer ${name}`}
                      confirmText={`${name} ne participera plus au Secret Santa.`}
                      confirmButton="Retirer"
                      destructive
                      variant="destructive-ghost"
                      onClick={() => onRemove(user.id)}
                      disabled={loading}
                    >
                      <Trash2 />
                    </ConfirmIconButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  </Card>
);
