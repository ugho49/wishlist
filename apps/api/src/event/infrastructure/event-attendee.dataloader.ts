import type { BatchLoad } from '@znight/graphql';
import type { HttpContext } from '@znight/http';

import { type AttendeeId } from '@wishlist/common';
import { Injectable } from '@znight/core';

import { findCurrentUser } from '../../auth/infrastructure/auth.context';
import { type EventAttendee } from '../../gql/generated-types';
import { GetEventAttendeesByIdsUseCase } from '../application/query/get-event-attendees-by-ids.use-case';
import { GetVisiblePendingEmailsUseCase } from '../application/query/get-visible-pending-emails.use-case';
import { eventMapper } from './event.mapper';

@Injectable()
export class EventAttendeesById implements BatchLoad<AttendeeId, EventAttendee | null> {
  constructor(private readonly getEventAttendeesByIdsUseCase: GetEventAttendeesByIdsUseCase) {}

  async load(attendeeIds: readonly AttendeeId[]): Promise<readonly (EventAttendee | null)[]> {
    const attendees = await this.getEventAttendeesByIdsUseCase.execute({ attendeeIds: [...attendeeIds] });

    // Map attendees to maintain order and length matching input IDs
    const attendeeMap = new Map(attendees.map(a => [a.id, eventMapper.toGqlEventAttendee(a)]));

    return attendeeIds.map(id => attendeeMap.get(id) ?? null);
  }
}

/** The address of each invitee without an account, `null` when the current user may not see it. */
@Injectable({ scope: 'request' })
export class VisiblePendingEmailsByAttendeeId implements BatchLoad<AttendeeId, string | null> {
  constructor(
    private readonly getVisiblePendingEmailsUseCase: GetVisiblePendingEmailsUseCase,
    private readonly http: HttpContext,
  ) {}

  async load(attendeeIds: readonly AttendeeId[]): Promise<readonly (string | null)[]> {
    const currentUser = findCurrentUser(this.http);
    if (!currentUser) return attendeeIds.map(() => null);

    const emails = await this.getVisiblePendingEmailsUseCase.execute({ currentUser, attendeeIds: [...attendeeIds] });
    return attendeeIds.map(id => emails.get(id) ?? null);
  }
}
