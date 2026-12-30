import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { type EventId, type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { type AssignableRole } from '../../domain/attendee-role.enum';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { EventAttendee } from '../../domain/model/event-attendee.model';
import { AttendeeInviter } from '../attendee-inviter';
import { type Invitee, InviteeEmails } from '../invitee-emails';
import { assertRegularEvent } from '../regular-event';

export type AddAttendeeInput = {
  currentUser: ICurrentUser;
  eventId: EventId;
  newAttendee: Invitee & { role?: AssignableRole };
};

export type AddAttendeeOutput = {
  attendee: EventAttendee;
};

@Injectable()
export class AddAttendeeUseCase {
  private readonly logger = getLogger(AddAttendeeUseCase.name);

  constructor(
    private readonly eventRepository: EventRepository,
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly userRepository: UserRepository,
    private readonly transactionManager: TransactionManager,
    private readonly eventBus: EventPublisher,
    private readonly inviteeEmails: InviteeEmails,
    private readonly attendeeInviter: AttendeeInviter,
  ) {}

  async execute(input: AddAttendeeInput): Promise<AddAttendeeOutput> {
    const { eventId, currentUser } = input;
    this.logger.info('Add attendee request received', { eventId, currentUser });

    const added = await this.transactionManager.runInTransaction(async tx => {
      const event = await this.eventRepository.lockByIdOrFail(eventId, tx);

      if (!event.canEdit(currentUser)) {
        throw new ForbiddenException('Only creators and admins of the event can add an attendee');
      }

      assertRegularEvent(event);

      const invitedBy = await this.userRepository.findByIdOrFail(currentUser.id, tx);
      invitedBy.assertCanEmailOthers();

      const [email = ''] = await this.inviteeEmails.resolve(currentUser.id, [input.newAttendee], tx);

      if (event.presentAttendees().some(attendee => attendee.getEmail() === email)) {
        throw new BusinessRuleException('ATTENDEE_ALREADY_INVITED', 'This attendee already exist for this event');
      }

      const [newAttendee] = (await this.attendeeInviter.invite(
        { eventId, invitedBy: currentUser.id, invitations: [{ email, role: input.newAttendee.role }] },
        tx,
      )) as [EventAttendee];

      this.logger.info('Saving attendee...', { eventId, attendeeId: newAttendee.id });
      await this.attendeeRepository.save(newAttendee, tx);

      return { event, newAttendee, invitedBy };
    });

    const { event, newAttendee, invitedBy } = added;

    await this.eventBus.publish(
      new AttendeeAddedEvent({
        event,
        newAttendee,
        invitedBy,
      }),
    );

    return { attendee: newAttendee };
  }
}
