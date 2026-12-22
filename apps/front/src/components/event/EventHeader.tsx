import type { EventId } from '@wishlist/common';
import type { ReactNode } from 'react';
import type { EventAttendee } from './event.types';

import { useNavigate } from '@tanstack/react-router';
import { CalendarDays, EllipsisVertical, Gift, Hourglass, MailPlus, Pencil, UsersRound } from 'lucide-react';
import { DateTime } from 'luxon';

import { TabValues } from '../../routes/_authenticated/_with-layout/events/$eventId/edit';
import { getCountdown } from '../../utils/countdown.utils';
import { Description } from '../common/Description';
import { PageBreadcrumbs } from '../common/PageBreadcrumbs';
import {
  MetaChip,
  MetaChipButton,
  PageHero,
  PageHeroAbout,
  PageHeroActions,
  PageHeroMedia,
  PageHeroMeta,
  PageHeroTitle,
} from '../common/PageHero';
import { Avatar, AvatarGroup } from '../ui/avatar';
import { Button } from '../ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { EventIcon } from './EventIcon';

const attendeeInitials = (attendee: EventAttendee) =>
  attendee.user
    ? `${attendee.user.firstName[0] ?? ''}${attendee.user.lastName[0] ?? ''}`.toUpperCase()
    : (attendee.pendingEmail?.[0]?.toUpperCase() ?? '?');

export type EventHeaderProps = {
  icon?: string;
  title: string;
  description?: string;
  eventDate: string;
  eventId: EventId;
  attendees: EventAttendee[];
  currentUserCanEdit: boolean;
  openAttendeesDialog: () => void;
  /** Left out when the attendees cannot be reminded (finished event). */
  openRemindAttendeesDialog?: () => void;
  secretSanta?: ReactNode;
};

export const EventHeader = ({
  icon,
  title,
  description,
  eventDate,
  eventId,
  attendees,
  currentUserCanEdit,
  openAttendeesDialog,
  openRemindAttendeesDialog,
  secretSanta,
}: EventHeaderProps) => {
  const navigate = useNavigate();
  const countdown = getCountdown(eventDate);
  const date = DateTime.fromISO(eventDate);

  const goToEdit = (tab?: TabValues) =>
    void navigate({ to: '/events/$eventId/edit', params: { eventId }, search: tab ? { tab } : {} });

  return (
    <>
      <PageBreadcrumbs items={[{ label: 'Évènements', to: '/events' }, { label: title }]} />

      <PageHero>
        <PageHeroMedia>
          <EventIcon icon={icon} size="large" />
        </PageHeroMedia>

        <PageHeroTitle>{title}</PageHeroTitle>

        <PageHeroMeta>
          <MetaChip>
            <CalendarDays aria-hidden />
            <span className="sm:hidden">{date.toLocaleString(DateTime.DATE_MED)}</span>
            <span className="max-sm:hidden">{date.toLocaleString(DateTime.DATE_HUGE)}</span>
          </MetaChip>
          <MetaChip tone={countdown.className}>
            <Hourglass aria-hidden />
            {countdown.label}
          </MetaChip>
          <MetaChipButton type="button" onClick={openAttendeesDialog}>
            {attendees.length > 0 ? (
              <AvatarGroup max={3} total={Math.min(attendees.length, 3)} className="-space-x-1.5">
                {attendees.map(attendee => (
                  <Avatar
                    key={attendee.id}
                    src={attendee.user?.pictureUrl ?? undefined}
                    className="size-5 text-[0.6rem]"
                  >
                    {attendeeInitials(attendee)}
                  </Avatar>
                ))}
              </AvatarGroup>
            ) : (
              <UsersRound aria-hidden />
            )}
            {attendees.length} {attendees.length > 1 ? 'participants' : 'participant'}
          </MetaChipButton>
        </PageHeroMeta>

        {currentUserCanEdit && (
          <PageHeroActions>
            <Button variant="outline" onClick={() => goToEdit()} className="h-10 px-4 max-sm:w-10 max-sm:px-0">
              <Pencil aria-hidden />
              <span className="max-sm:sr-only">Modifier</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" aria-label="Plus d'options" className="h-10 w-10 px-0">
                  <EllipsisVertical aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => goToEdit(TabValues.attendees)}>
                  <UsersRound aria-hidden />
                  Gérer les participants
                </DropdownMenuItem>
                {openRemindAttendeesDialog ? (
                  <DropdownMenuItem onSelect={openRemindAttendeesDialog}>
                    <MailPlus aria-hidden />
                    Relancer les participants
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => goToEdit(TabValues.secretSanta)}>
                  <Gift aria-hidden />
                  Gérer le Secret Santa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </PageHeroActions>
        )}

        {secretSanta}

        {description && (
          <PageHeroAbout>
            <Description text={description} variant="plain" />
          </PageHeroAbout>
        )}
      </PageHero>
    </>
  );
};
