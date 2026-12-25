import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { type EventId, type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { BadRequestException, ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { type UserRepository } from '../../../user/domain/repository/user.repository';
import { AttendeeRole } from '../../domain/attendee-role.enum';
import { AttendeeAddedEvent } from '../../domain/event/attendee-added.event';
import { EventAttendee } from '../../domain/model/event-attendee.model';
import { invitationRateLimitRule } from '../invitation-rate-limit';
import { type Invitee, InviteeEmails } from '../invitee-emails';
import { assertRegularEvent } from '../regular-event';

export type AddAttendeeInput = {
  currentUser: ICurrentUser;
  eventId: EventId;
  newAttendee: Invitee & { role?: AttendeeRole };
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
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
    private readonly inviteeEmails: InviteeEmails,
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

      const [email = ''] = await this.inviteeEmails.resolve(currentUser.id, [input.newAttendee], tx);

      if (event.presentAttendees().some(attendee => attendee.getEmail() === email)) {
        throw new BusinessRuleException('ATTENDEE_ALREADY_INVITED', 'This attendee already exist for this event');
      }

      const role = input.newAttendee.role ?? AttendeeRole.PARTICIPANT;

      if (role === AttendeeRole.CREATOR) {
        throw new BadRequestException('Cannot assign the creator role to an attendee');
      }

      await this.rateLimiter.consume([invitationRateLimitRule(currentUser.id, this.rateLimitConfig)]);

      const [user] = await this.userRepository.findVerifiedByEmails([email], tx);
      const id = this.attendeeRepository.newId();
      const newAttendee = user
        ? EventAttendee.createFromExistingUser({ id, eventId, user, role })
        : EventAttendee.createFromNonExistingUser({ id, eventId, pendingEmail: email, role });

      this.logger.info('Saving attendee...', { eventId, attendeeId: id });
      await this.attendeeRepository.save(newAttendee, tx);

      return { event, newAttendee };
    });

    const { event, newAttendee } = added;
    const invitedBy = await this.userRepository.findByIdOrFail(currentUser.id);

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
