import type { EventId } from '@wishlist/common';
import type { EventAttendee } from './event.types';

import { Link } from '@tanstack/react-router';
import { MailPlus, UsersRound } from 'lucide-react';

import { EventAttendeeStatus } from '../../gql';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { attendeeName } from './attendee-name';
import { EditEventTab } from './edit-event-tab';
import { AttendeeListItem, ListItemAttendee } from './ListItemAttendee';

export interface EventAttendeesDialogProps {
  open: boolean;
  handleClose: () => void;
  eventId: EventId;
  currentUserCanEdit: boolean;
  attendees: EventAttendee[];
  /** Left out when the attendees cannot be reminded (finished event). */
  openRemindAttendeesDialog?: () => void;
}

export const EventAttendeesDialog = ({
  open,
  attendees,
  handleClose,
  eventId,
  currentUserCanEdit,
  openRemindAttendeesDialog,
}: EventAttendeesDialogProps) => (
  <Dialog
    open={open}
    onClose={handleClose}
    title="Participants"
    size="sm"
    footer={
      currentUserCanEdit ? (
        <>
          {openRemindAttendeesDialog ? (
            <Button variant="ghost" onClick={openRemindAttendeesDialog}>
              <MailPlus aria-hidden />
              Relancer
            </Button>
          ) : null}
          <Button asChild variant="secondary">
            <Link to="/events/$eventId/edit" params={{ eventId }} search={{ tab: EditEventTab.attendees }}>
              <UsersRound aria-hidden />
              Gérer les participants
            </Link>
          </Button>
        </>
      ) : null
    }
  >
    <ul className="divide-y">
      {attendees.map(attendee => (
        <AttendeeListItem key={attendee.id}>
          <ListItemAttendee
            role={attendee.role}
            userName={attendeeName(attendee)}
            isPending={attendee.status === EventAttendeeStatus.Invited}
            email={attendee.user?.email}
            pictureUrl={attendee.user?.pictureUrl ?? undefined}
          />
        </AttendeeListItem>
      ))}
    </ul>
  </Dialog>
);
