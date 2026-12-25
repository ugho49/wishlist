import type { EventId, SecretSantaUserId, UserId } from '@wishlist/common';
import type { SecretSantaUserItem } from '../secret-santa.types';
import type { SecretSantaActions } from '../useSecretSantaActions';

import { Link } from '@tanstack/react-router';
import { EllipsisVertical, UserMinus, UserX } from 'lucide-react';
import { useState } from 'react';

import { AttendeeRole, EventAttendeeStatus } from '../../../gql';
import { Card } from '../../common/Card';
import { attendeeInitials, attendeeName, LEFT_ATTENDEE_DETAIL } from '../../event/attendee-name';
import { Avatar } from '../../ui/avatar';
import { Button } from '../../ui/button';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../ui/dropdown-menu';
import { ExclusionsDialog } from '../ExclusionsDialog';
import { InviteSection } from './InviteSection';
import { findFilledWishlist, type SecretSantaWishlist } from './secret-santa-wishlist';

type ParticipantsCardProps = {
  eventId: EventId;
  users: SecretSantaUserItem[];
  wishlists: SecretSantaWishlist[];
  currentUserId?: UserId;
  title: string;
  /** Undefined when the invitation link is closed, or not theirs to share. */
  joinUrl?: string;
  justCreated: boolean;
  /** Undefined when nothing can change anymore, and for a participant, who only reads. */
  actions?: SecretSantaActions;
};

const exclusionsLabel = (user: SecretSantaUserItem, users: SecretSantaUserItem[]) => {
  const names = users.filter(({ id }) => user.exclusions.includes(id)).map(({ attendee }) => attendeeName(attendee));
  return names.length > 0 ? `Ne tirera pas ${names.join(', ')}` : undefined;
};

const wishesLabel = ({ attendee }: SecretSantaUserItem, wishlist: SecretSantaWishlist | undefined) => {
  if (attendee.status === EventAttendeeStatus.Left) return LEFT_ATTENDEE_DETAIL;
  if (!attendee.user) return 'Tirage par email, sans compte';
  if (!wishlist) return 'Pas encore de souhaits';
  return `${wishlist.items.length} souhait${wishlist.items.length > 1 ? 's' : ''}`;
};

/** Removing someone replaces the link they came with. The organizer stays theirs, and can come back. */
const removalText = ({ attendee }: SecretSantaUserItem, isLinkOpen: boolean) =>
  [
    `${attendeeName(attendee)} ne participera plus au Secret Santa.`,
    isLinkOpen && attendee.role !== AttendeeRole.Creator
      ? "Le lien d'invitation va changer : envoyez le nouveau à ceux qui n'ont pas encore rejoint."
      : undefined,
  ]
    .filter(Boolean)
    .join(' ');

/** Who takes part, their lists, and, for the organizer, how to bring the others in. */
export const ParticipantsCard = ({
  eventId,
  users,
  wishlists,
  currentUserId,
  title,
  joinUrl,
  justCreated,
  actions,
}: ParticipantsCardProps) => {
  const [excludingId, setExcludingId] = useState<SecretSantaUserId>();
  const [removing, setRemoving] = useState<SecretSantaUserItem>();
  const editable = actions !== undefined;
  const excluding = users.find(({ id }) => id === excludingId);

  return (
    <Card asChild className="flex flex-col gap-4">
      <section>
        {actions ? <InviteSection title={title} joinUrl={joinUrl} justCreated={justCreated} actions={actions} /> : null}

        <h2 className="text-lg">
          Participants <span className="text-muted-foreground">{users.length}</span>
        </h2>
        {users.length === 0 ? (
          <p className="text-muted-foreground text-sm">Personne pour l'instant.</p>
        ) : (
          <ul className="-my-2 divide-y">
            {users.map(user => {
              const { attendee } = user;
              const name = attendeeName(attendee);
              const wishlist = findFilledWishlist(wishlists, attendee.user?.id);
              const detail = (editable ? exclusionsLabel(user, users) : undefined) ?? wishesLabel(user, wishlist);

              return (
                <li key={user.id} className="flex min-h-15 items-center gap-3 py-2">
                  <Avatar src={attendee.user?.pictureUrl}>{attendeeInitials(attendee)}</Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sm">
                      {name}
                      {attendee.user && attendee.user.id === currentUserId ? (
                        <span className="font-normal text-muted-foreground"> (vous)</span>
                      ) : null}
                    </p>
                    <p className="truncate text-muted-foreground text-xs">{detail}</p>
                  </div>
                  {wishlist ? (
                    <Button asChild variant="secondary" size="sm">
                      <Link
                        to="/wishlists/$wishlistId"
                        params={{ wishlistId: wishlist.id }}
                        search={{ fromEvent: eventId }}
                        aria-label={`Voir la liste de ${name}`}
                      >
                        <span className="max-[24rem]:hidden">Voir la liste</span>
                        <span className="min-[24rem]:hidden">Liste</span>
                      </Link>
                    </Button>
                  ) : null}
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
            {excluding ? (
              <ExclusionsDialog
                user={excluding}
                users={users}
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
              text={removing ? removalText(removing, joinUrl !== undefined) : ''}
              confirmLabel="Retirer"
              destructive
            />
          </>
        ) : null}
      </section>
    </Card>
  );
};
