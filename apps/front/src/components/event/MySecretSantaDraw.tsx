import type { AttendeeId, EventId } from '@wishlist/common';
import type { EventDetail } from './event.types';

import { Euro, Hourglass, MessageSquareText, UsersRound } from 'lucide-react';
import { DateTime } from 'luxon';
import { useCallback, useRef, useState } from 'react';
import { useMediaQuery } from 'usehooks-ts';

import { SecretSantaStatus } from '../../gql';
import { useMySecretSantaDraw, useSecretSantaDrawReveal } from '../../hooks';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { wholeEurosFormatter } from '../../utils/currency.utils';
import { MarkdownContent } from '../common/MarkdownContent';
import { MetaChip, MetaChipButton } from '../common/PageHero';
import { Avatar } from '../ui/avatar';
import { Dialog } from '../ui/dialog';
import { SecretSantaBaubleScratch } from './SecretSantaBaubleScratch';
import { SecretSantaRow, SecretSantaRowActions, SecretSantaRowLead } from './SecretSantaHeroRow';

const EASTER_EGG_CLICKS = 4;
const EASTER_EGG_CLICK_MS = 450;

type OrganizerNoteDialogProps = {
  open: boolean;
  onClose: () => void;
  note: string;
};

const OrganizerNoteDialog = ({ open, onClose, note }: OrganizerNoteDialogProps) => (
  <Dialog open={open} onClose={onClose} title="Le mot de l'organisateur" description="Secret Santa">
    <MarkdownContent text={note} />
  </Dialog>
);

const getBudgetLabel = (budget: string | undefined, long: boolean) => {
  if (!budget) return 'Budget libre';
  return long ? `Budget max ${budget}` : `${budget} max`;
};

type MySecretSantaDrawProps = {
  eventId: EventId;
  eventTitle: string;
  eventDate: string;
  secretSanta?: EventDetail['secretSanta'];
  currentAttendeeId?: AttendeeId;
};

export const MySecretSantaDraw = ({
  eventId,
  eventTitle,
  eventDate,
  secretSanta,
  currentAttendeeId,
}: MySecretSantaDrawProps) => {
  const { mySecretSantaDraw: draw, revealed } = useMySecretSantaDraw(eventId);
  const { isRevealed, markRevealed } = useSecretSantaDrawReveal(eventId, revealed);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isUpSm = useBreakpoint('sm');
  const [replayScratch, setReplayScratch] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const clickStreakRef = useRef({ count: 0, lastAt: 0 });

  const handleRowClick = useCallback(() => {
    const now = Date.now();
    const { count, lastAt } = clickStreakRef.current;
    const nextCount = now - lastAt > EASTER_EGG_CLICK_MS ? 1 : count + 1;
    clickStreakRef.current = { count: nextCount, lastAt: now };
    if (nextCount >= EASTER_EGG_CLICKS) {
      clickStreakRef.current = { count: 0, lastAt: 0 };
      setReplayScratch(true);
    }
  }, []);

  const isPendingParticipant =
    !draw &&
    secretSanta?.status === SecretSantaStatus.Created &&
    secretSanta.users.some(user => user.attendeeId === currentAttendeeId);

  if (!draw && !isPendingParticipant) {
    return;
  }

  const note = secretSanta?.description;
  const budget = secretSanta?.budget ? wholeEurosFormatter.format(secretSanta.budget) : undefined;
  const facts = secretSanta && (
    <SecretSantaRowActions>
      <MetaChip tone={budget ? 'success' : undefined}>
        <Euro />
        {getBudgetLabel(budget, isUpSm)}
      </MetaChip>
      {note ? (
        <MetaChipButton
          type="button"
          className="min-h-10"
          aria-haspopup="dialog"
          onClick={event => {
            event.stopPropagation();
            setNoteOpen(true);
          }}
        >
          <MessageSquareText />
          Le mot de l'organisateur
        </MetaChipButton>
      ) : (
        <MetaChip>
          <UsersRound />
          {secretSanta.users.length} participants
        </MetaChip>
      )}
    </SecretSantaRowActions>
  );
  const noteDialog = note && <OrganizerNoteDialog open={noteOpen} onClose={() => setNoteOpen(false)} note={note} />;

  if (!draw) {
    return (
      <>
        <SecretSantaRow aria-label="Secret Santa">
          <SecretSantaRowLead
            visual={<Hourglass />}
            eyebrow="Secret Santa · tirage en préparation"
            title="Tu découvriras bientôt à qui offrir"
          />
          {facts}
        </SecretSantaRow>
        {noteDialog}
      </>
    );
  }

  const displayName = draw.pendingEmail
    ? (draw.pendingName ?? draw.pendingEmail)
    : `${draw.user?.firstName} ${draw.user?.lastName}`;
  const pictureUrl = draw.user?.pictureUrl ?? undefined;
  const initials = draw.user ? `${draw.user.firstName[0] ?? ''}${draw.user.lastName[0] ?? ''}`.toUpperCase() : '?';
  const eventIsPast = DateTime.fromISO(eventDate).startOf('day') < DateTime.now().startOf('day');
  const firstVisitScratch = !isRevealed && !prefersReducedMotion && !eventIsPast;

  if (firstVisitScratch) {
    return (
      <SecretSantaBaubleScratch
        displayName={displayName}
        eventTitle={eventTitle}
        pictureUrl={pictureUrl}
        onRevealed={markRevealed}
      />
    );
  }

  return (
    <>
      {replayScratch && (
        <SecretSantaBaubleScratch
          displayName={displayName}
          eventTitle={eventTitle}
          pictureUrl={pictureUrl}
          onRevealed={() => setReplayScratch(false)}
        />
      )}
      <SecretSantaRow aria-label="Mon Secret Santa" onClick={handleRowClick}>
        <SecretSantaRowLead
          visual={
            <Avatar
              src={pictureUrl}
              square
              className="size-full rounded-2xl bg-success-soft font-semibold text-success"
            >
              {initials}
            </Avatar>
          }
          eyebrow="Secret Santa · tu offres à"
          title={displayName}
        />
        {facts}
      </SecretSantaRow>
      {noteDialog}
    </>
  );
};
