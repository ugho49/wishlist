import type { AttendeeId, EventId } from '@wishlist/common';
import type { RootState } from '../../core/store';
import type { EventPageGetEventQuery } from '../../gql';
import type { EventAttendee } from './event.types';

import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
  AttendeeRole,
  BusinessRuleCode,
  EventAttendeeStatus,
  useAddEventAttendeeMutation,
  useEventPageGetEventQuery,
  useGetSecretSantaForEventQuery,
  useRemoveEventAttendeeMutation,
  useUpdateEventAttendeeRoleMutation,
} from '../../gql';
import { useSettle } from '../../hooks';
import { useCurrentUserId } from '../../hooks/useCurrentUserId';
import { useMustConfirmEmail } from '../../hooks/useMustConfirmEmail';
import { Card } from '../common/Card';
import { ConfirmIconButton } from '../common/ConfirmIconButton';
import { Subtitle } from '../common/Subtitle';
import { ConfirmEmailNotice } from '../user/ConfirmEmail';
import { type OptionType, SearchUserSelect, toInvitee } from '../user/SearchUserSelect';
import { AttendeeRolesHint } from './AttendeeRolesHint';
import { attendeeName } from './attendee-name';
import { INVITATIONS_RATE_LIMITED_MESSAGE } from './event.messages';
import { AttendeeListItem, ListItemAttendee } from './ListItemAttendee';

export type EditEventAttendeesProps = {
  eventId: EventId;
  attendees: EventAttendee[];
};

const selectEmail = (state: RootState) => state.auth.user?.email;

export const EditEventAttendees = ({ eventId, attendees }: EditEventAttendeesProps) => {
  const currentUserId = useCurrentUserId();
  const currentUserEmail = useSelector(selectEmail);
  const mustConfirmEmail = useMustConfirmEmail();
  const settle = useSettle();
  const queryClient = useQueryClient();

  const excluded = useMemo(
    () => ({
      userIds: attendees.flatMap(({ user }) => (user ? [user.id] : [])),
      emails: [...attendees.map(({ user, pendingEmail }) => user?.email ?? pendingEmail), currentUserEmail],
    }),
    [attendees, currentUserEmail],
  );

  const eventQueryKey = useEventPageGetEventQuery.getKey({ eventId });
  const invalidateEvent = () => queryClient.invalidateQueries({ queryKey: eventQueryKey });
  const invalidateSecretSanta = () =>
    queryClient.invalidateQueries({ queryKey: useGetSecretSantaForEventQuery.getKey({ eventId }) });

  const patchAttendeeRole = (attendeeId: AttendeeId, role: AttendeeRole) => {
    queryClient.setQueryData<EventPageGetEventQuery>(eventQueryKey, current => {
      const event = current?.event;
      if (event?.__typename !== 'Event') return current;
      return {
        ...current,
        event: {
          ...event,
          attendees: event.attendees.map(attendee => (attendee.id === attendeeId ? { ...attendee, role } : attendee)),
        },
      };
    });
  };

  const { mutateAsync: addAttendeeMutation, isPending: addAttendeePending } = useAddEventAttendeeMutation();
  const { mutateAsync: removeAttendeeMutation, isPending: deleteAttendeePending } = useRemoveEventAttendeeMutation();
  const { mutateAsync: updateRoleMutation, isPending: updateRolePending } = useUpdateEventAttendeeRoleMutation();

  const addAttendee = async (picked: OptionType) => {
    const added = await settle(
      addAttendeeMutation({ eventId, input: { ...toInvitee(picked), role: AttendeeRole.Participant } }),
      {
        success: "Participant ajouté à l'évènement !",
        messages: { [BusinessRuleCode.RateLimited]: INVITATIONS_RATE_LIMITED_MESSAGE },
      },
    );
    if (!added) return;

    void invalidateEvent();
  };

  const deleteAttendee = async (attendeeId: AttendeeId) => {
    const removed = await settle(removeAttendeeMutation({ eventId, attendeeId }), {
      success: "Participant supprimé de l'évènement !",
    });
    if (!removed) return;

    void invalidateEvent();
    void invalidateSecretSanta();
  };

  const updateRole = async (attendeeId: AttendeeId, role: AttendeeRole) => {
    const updated = await settle(updateRoleMutation({ eventId, attendeeId, role }), { success: 'Rôle mis à jour' });
    if (!updated) return;

    patchAttendeeRole(attendeeId, role);
  };

  const loading = useMemo(
    () => addAttendeePending || deleteAttendeePending || updateRolePending,
    [addAttendeePending, deleteAttendeePending, updateRolePending],
  );

  return (
    <Card>
      <div className="flex flex-col gap-4">
        <Subtitle className="mb-0">Gérer les participants</Subtitle>

        <AttendeeRolesHint />

        {mustConfirmEmail ? (
          <ConfirmEmailNotice>Confirmez votre adresse email pour inviter des participants.</ConfirmEmailNotice>
        ) : (
          <SearchUserSelect
            label="Ajouter un participant"
            disabled={loading}
            excluded={excluded}
            onChange={addAttendee}
          />
        )}
      </div>

      <ul className="mt-4 divide-y border-t">
        {attendees.map(attendee => {
          const isCurrentUser = attendee.user?.id === currentUserId;
          const isCreator = attendee.role === AttendeeRole.Creator;
          const canDelete = !isCurrentUser && !isCreator;
          const canChangeRole = !isCurrentUser && !isCreator;

          return (
            <AttendeeListItem
              key={attendee.id}
              className="animated fadeIn fast last:pb-0"
              secondaryAction={
                <ConfirmIconButton
                  disabled={!canDelete || loading}
                  confirmTitle="Enlever ce participant ?"
                  aria-label={`Enlever ${attendeeName(attendee)}`}
                  confirmText={
                    <>
                      Êtes-vous sur de retirer le participant <b>{attendeeName(attendee)}</b> de l'évènement ? Les
                      souhaits déjà ajoutés à ses listes ne sont pas perdus.
                    </>
                  }
                  onClick={() => deleteAttendee(attendee.id)}
                >
                  <Trash2 aria-hidden />
                </ConfirmIconButton>
              }
            >
              <ListItemAttendee
                role={attendee.role}
                userName={attendeeName(attendee)}
                isPending={attendee.status === EventAttendeeStatus.Invited}
                email={attendee.user?.email}
                pictureUrl={attendee.user?.pictureUrl ?? undefined}
                roleEditable={canChangeRole}
                roleDisabled={loading}
                onRoleChange={role => updateRole(attendee.id, role)}
              />
            </AttendeeListItem>
          );
        })}
      </ul>
    </Card>
  );
};
