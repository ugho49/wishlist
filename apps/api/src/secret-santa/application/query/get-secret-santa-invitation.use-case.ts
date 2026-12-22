import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

import { type EventRepository } from '../../../event/domain/repository/event.repository';
import { organizerOf } from '../standalone-secret-santa';

export type GetSecretSantaInvitationInput = {
  token: string;
};

export type SecretSantaInvitation = {
  title: string;
  description?: string;
  budget?: number;
  eventDate: Date;
  organizerFirstName: string;
  participantsCount: number;
  /** False once the draw is done or the date has passed. */
  canJoin: boolean;
};

/**
 * What the invitation link shows before signing in. Anyone may hold the link, so it says who organizes it (first name
 * only) and how many people take part, never who they are.
 */
@Injectable()
export class GetSecretSantaInvitationUseCase {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
  ) {}

  async execute(input: GetSecretSantaInvitationInput): Promise<SecretSantaInvitation> {
    const event = await this.eventRepository.findByShareToken(input.token);
    const secretSanta = event?.isStandaloneSecretSanta()
      ? await this.secretSantaRepository.findForEvent({ eventId: event.id })
      : undefined;

    if (!event || !secretSanta) {
      throw new NotFoundException('Secret santa not found');
    }

    return {
      title: event.title,
      description: secretSanta.description,
      budget: secretSanta.budget,
      eventDate: event.eventDate,
      organizerFirstName: organizerOf(event)?.firstName ?? '',
      participantsCount: secretSanta.users.length,
      canJoin: secretSanta.canBeModified() && !event.isFinished(),
    };
  }
}
