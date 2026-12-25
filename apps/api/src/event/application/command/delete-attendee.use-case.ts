import { type AttendeeId, type EventId, type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { EventDeparture } from '../event-departure';
import { assertRegularEvent } from '../regular-event';

export type DeleteAttendeeInput = {
  currentUser: ICurrentUser;
  attendeeId: AttendeeId;
  eventId: EventId;
};

@Injectable()
export class DeleteAttendeeUseCase {
  private readonly logger = getLogger(DeleteAttendeeUseCase.name);

  constructor(
    private readonly eventDeparture: EventDeparture,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: DeleteAttendeeInput): Promise<void> {
    this.logger.info('Delete attendee request received', { input });
    const { attendeeId, currentUser, eventId } = input;

    const deletedWishlistIds = await this.transactionManager.runInTransaction(async tx => {
      const locked = await this.eventDeparture.lockOne(eventId, tx);
      const { event, secretSanta } = locked;

      if (!event.canEdit(currentUser)) {
        throw new ForbiddenException('Only creators and admins of the event can delete an attendee');
      }

      assertRegularEvent(event);

      const attendee = event.attendees.find(({ id }) => id === attendeeId);

      if (!attendee) {
        throw new NotFoundException('Attendee not found');
      }

      if (attendee.user?.id === currentUser.id) {
        throw new ForbiddenException('You cannot delete yourself from the event');
      }

      if (attendee.isCreator()) {
        throw new ForbiddenException('You cannot delete the creator of the event');
      }

      // Removing someone would break the chain
      if (secretSanta?.isStarted() && secretSanta.hasUser(attendeeId)) {
        throw new BusinessRuleException(
          'USER_IN_STARTED_SECRET_SANTA',
          'This attendee takes part in the secret santa whose draw has started: cancel the draw before removing them',
        );
      }

      this.logger.info('Removing attendee from event...', { attendeeId, eventId });
      await this.eventDeparture.leave(attendee, locked, tx);

      return attendee.user ? this.eventDeparture.takeListsOut({ event, ownerId: attendee.user.id }, tx) : [];
    });

    await this.eventDeparture.removeLogos(deletedWishlistIds);
  }
}
