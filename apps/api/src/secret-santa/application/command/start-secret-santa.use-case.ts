import type { ICurrentUser, SecretSantaId } from '@wishlist/common';
import type { RateLimiter } from '../../../core/rate-limit/rate-limiter';
import type { UserRepository } from '../../../user/domain/repository/user.repository';
import type { SecretSanta } from '../../domain/model/secret-santa.model';
import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { SecretSantaDrawError } from '@wishlist/common';
import { Injectable } from '@znight/core';
import { EventPublisher } from '@znight/events';
import { ForbiddenException } from '@znight/http';
import { getLogger } from '@znight/observability';

import { BusinessRuleException } from '../../../core/common/business-rule.exception';
import { TransactionManager } from '../../../core/database/transaction-manager';
import { RateLimitConfig } from '../../../core/rate-limit/rate-limit.config';
import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { SecretSantaStartedEvent } from '../../domain/event/secret-santa-started.event';
import { consumeDraw } from '../draw-rate-limit';

export type StartSecretSantaInput = {
  currentUser: ICurrentUser;
  secretSantaId: SecretSantaId;
};

@Injectable()
export class StartSecretSantaUseCase {
  private readonly logger = getLogger(StartSecretSantaUseCase.name);

  constructor(
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly eventRepository: EventRepository,
    private readonly userRepository: UserRepository,
    private readonly eventBus: EventPublisher,
    private readonly transactionManager: TransactionManager,
    private readonly rateLimiter: RateLimiter,
    private readonly rateLimitConfig: RateLimitConfig,
  ) {}

  async execute(command: StartSecretSantaInput): Promise<void> {
    this.logger.info('Start secret santa request received', { command });
    // Two clicks at once make one draw, and nobody joins or leaves while it is made
    const started = await this.transactionManager.runInTransaction(async tx => {
      const current = await this.secretSantaRepository.lockByIdOrFail(command.secretSantaId, tx);
      const event = await this.eventRepository.findByIdOrFail(current.eventId, tx);

      if (!event.canEdit(command.currentUser)) {
        throw new ForbiddenException('Event cannot be edited by this user');
      }

      current.assertCanBeModified();

      if (event.isFinished()) {
        throw new BusinessRuleException('EVENT_FINISHED', 'Event is already finished');
      }

      // Those added by their address only hear from the app now: adding them sent nothing
      const organizer = await this.userRepository.findByIdOrFail(command.currentUser.id, tx);
      organizer.assertCanEmailOthers();

      this.logger.info('Starting secret santa and assigning draw...', { secretSantaId: current.id });
      const secretSanta = this.draw(current);
      await consumeDraw(this.rateLimiter, this.rateLimitConfig, {
        userId: command.currentUser.id,
        secretSantaId: secretSanta.id,
        participants: secretSanta.users.length,
      });

      this.logger.info('Saving secret santa...', { secretSantaId: secretSanta.id });
      await this.secretSantaRepository.save(secretSanta, tx);

      return { event, secretSanta };
    });

    const { event, secretSanta } = started;
    const drawns = secretSanta.users.flatMap(user => {
      const attendee = event.attendees.find(a => a.id === user.attendeeId);
      if (!attendee) return [];

      return [
        {
          attendeeId: attendee.id,
          email: attendee.getEmail(),
          userId: attendee.user?.id,
          revealToken: user.revealToken,
        },
      ];
    });

    await this.eventBus.publish(
      new SecretSantaStartedEvent({
        eventTitle: event.title,
        eventId: event.id,
        organizers: event.organizerNames(),
        budget: secretSanta.budget ?? undefined,
        description: secretSanta.description ?? undefined,
        isStandalone: event.isStandaloneSecretSanta(),
        drawns,
      }),
    );
  }

  private draw(secretSanta: SecretSanta): SecretSanta {
    try {
      return secretSanta.startAndAssignDraw();
    } catch (error) {
      if (error instanceof SecretSantaDrawError) {
        throw new BusinessRuleException('SECRET_SANTA_DRAW_IMPOSSIBLE', error.message);
      }
      throw error;
    }
  }
}
