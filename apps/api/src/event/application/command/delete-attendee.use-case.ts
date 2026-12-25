import type { WishlistItemRepository } from '../../../item/domain/wishlist-item.repository';
import type { SecretSantaRepository } from '../../../secret-santa/domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../../secret-santa/domain/repository/secret-santa-user.repository';
import type { EventRepository } from '../../domain/repository/event.repository';
import type { EventAttendeeRepository } from '../../domain/repository/event-attendee.repository';

import { type AttendeeId, type EventId, type ICurrentUser } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { ForbiddenException, NotFoundException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { type WishlistRepository } from '../../../wishlist/domain/wishlist.repository';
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
    private readonly attendeeRepository: EventAttendeeRepository,
    private readonly eventRepository: EventRepository,
    private readonly wishlistRepository: WishlistRepository,
    private readonly itemRepository: WishlistItemRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: DeleteAttendeeInput): Promise<void> {
    this.logger.info('Delete attendee request received', { input });
    const { attendeeId, currentUser, eventId } = input;

    const event = await this.eventRepository.findByIdOrFail(eventId);

    if (!event.canEdit(currentUser)) {
      throw new ForbiddenException('Only creators and admins of the event can delete an attendee');
    }

    assertRegularEvent(event);

    const attendee = event.attendees.find(a => a.id === attendeeId);

    if (!attendee) {
      throw new NotFoundException('Attendee not found');
    }

    if (attendee.user?.id === currentUser.id) {
      throw new ForbiddenException('You cannot delete yourself from the event');
    }

    if (attendee.isCreator()) {
      throw new ForbiddenException('You cannot delete the creator of the event');
    }

    const eventSecretSanta = await this.secretSantaRepository.findForEvent({ eventId: attendee.eventId });
    const attendeeUserId = attendee.user?.id;

    const attendeeWishlistsForEvent =
      attendeeUserId === undefined
        ? []
        : (await this.wishlistRepository.findByEvent(attendee.eventId)).filter(wishlist =>
            wishlist.isOwner(attendeeUserId),
          );

    await this.transactionManager.runInTransaction(async tx => {
      // A secret santa participation references the attendee without cascade: leave a secret santa that
      // is not drawn yet, refuse when its draw has started (removing someone breaks the chain).
      const secretSanta =
        eventSecretSanta && (await this.secretSantaRepository.lockByIdOrFail(eventSecretSanta.id, tx));
      const secretSantaParticipation = secretSanta?.users.find(user => user.attendeeId === attendeeId);

      if (secretSantaParticipation && secretSanta?.isStarted()) {
        throw new BusinessRuleException(
          'USER_IN_STARTED_SECRET_SANTA',
          'This attendee takes part in the secret santa whose draw has started: cancel the draw before removing them',
        );
      }

      if (secretSantaParticipation) {
        this.logger.info('Removing attendee from secret santa...', {
          attendeeId,
          secretSantaId: secretSantaParticipation.secretSantaId,
          secretSantaUserId: secretSantaParticipation.id,
        });
        await this.secretSantaUserRepository.delete(secretSantaParticipation, tx);
      }

      this.logger.info('Removing attendee from event...', { attendeeId, eventId });
      // Remove the attendee from the event
      await this.attendeeRepository.delete(attendeeId, tx);

      this.logger.info('Checking wishlists where the attendee is the owner...', { eventId, attendeeId });
      // Check if this is ok for the wishlists
      for (const wishlist of attendeeWishlistsForEvent) {
        if (wishlist.eventIds.length > 1 || wishlist.canStandWithoutEvent()) {
          this.logger.info('Unlinking event from wishlist...', { wishlistId: wishlist.id, eventId: attendee.eventId });
          const updatedWishlist = wishlist.unlinkEvent(attendee.eventId);
          await this.wishlistRepository.save(updatedWishlist, tx);
          continue;
        }

        if (wishlist.eventIds.length === 1) {
          this.logger.info('Checking if the wishlist has items...', { wishlistId: wishlist.id });
          const items = await this.itemRepository.findByWishlist(wishlist.id, tx);

          if (items.length > 0) {
            this.logger.info('The wishlist has items...', { wishlistId: wishlist.id });
            throw new BusinessRuleException(
              'ATTENDEE_HAS_WISHLIST',
              'You cannot remove this attendee from the event because he have a list in this event and the list have only this event attached',
            );
          }
        }

        this.logger.info('Deleting wishlist...', { wishlistId: wishlist.id });
        await this.wishlistRepository.delete(wishlist.id, tx);
      }
    });
  }
}
