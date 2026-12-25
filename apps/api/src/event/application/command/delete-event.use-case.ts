import type { EventId, ICurrentUser } from '@wishlist/common';
import type { WishlistRepository } from '../../../wishlist/domain/repository/wishlist.repository';

import { Injectable } from '@znight/core';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { EventDeparture } from '../event-departure';
import { assertRegularEvent } from '../regular-event';

export type DeleteEventInput = {
  currentUser: ICurrentUser;
  eventId: EventId;
};

@Injectable()
export class DeleteEventUseCase {
  private readonly logger = getLogger(DeleteEventUseCase.name);

  constructor(
    private readonly eventDeparture: EventDeparture,
    private readonly wishlistRepository: WishlistRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: DeleteEventInput): Promise<void> {
    this.logger.info('Delete event request received', { input });
    const { currentUser, eventId } = input;

    await this.transactionManager.runInTransaction(async tx => {
      const locked = await this.eventDeparture.lockOne(eventId, tx);
      const { event, secretSanta } = locked;

      if (!event.canEdit(currentUser)) {
        throw new ForbiddenException('Only creators and admins of the event can delete it');
      }

      assertRegularEvent(event);

      // They are preparing a gift for the person they drew. Once the day has passed, the gifts are offered.
      if (secretSanta?.isStarted() && !event.isFinished()) {
        throw new BusinessRuleException(
          'EVENT_HAS_STARTED_SECRET_SANTA',
          'The draw of the secret santa of this event is made, it needs to be cancelled first',
        );
      }

      const wishlists = await this.wishlistRepository.findByEvent(event.id, tx);

      if (wishlists.length > 0) {
        throw new BusinessRuleException('EVENT_HAS_WISHLISTS', 'Event has wishlists, cannot delete it');
      }

      await this.eventDeparture.deleteEvent(locked, tx);
    });
  }
}
