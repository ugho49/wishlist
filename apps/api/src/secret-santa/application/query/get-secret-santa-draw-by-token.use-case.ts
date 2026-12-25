import type { SecretSantaRepository } from '../../domain/repository/secret-santa.repository';
import type { SecretSantaUserRepository } from '../../domain/repository/secret-santa-user.repository';

import { Injectable } from '@znight/core';
import { NotFoundException } from '@znight/http';

import { type EventRepository } from '../../../event/domain/repository/event.repository';

export type GetSecretSantaDrawByTokenInput = {
  token: string;
};

export type SecretSantaDrawForGuest = {
  title: string;
  description?: string;
  budget?: number;
  eventDate: Date;
  participantName: string;
  drawnName: string;
};

/** The draw of one participant, opened from the personal link of their email: no account needed. */
@Injectable()
export class GetSecretSantaDrawByTokenUseCase {
  constructor(
    private readonly secretSantaUserRepository: SecretSantaUserRepository,
    private readonly secretSantaRepository: SecretSantaRepository,
    private readonly eventRepository: EventRepository,
  ) {}

  async execute(input: GetSecretSantaDrawByTokenInput): Promise<SecretSantaDrawForGuest> {
    const participant = await this.secretSantaUserRepository.findByRevealToken(input.token);
    if (!participant?.drawUserId) throw new NotFoundException('Draw not found');

    const secretSanta = await this.secretSantaRepository.findByIdOrFail(participant.secretSantaId);
    const event = await this.eventRepository.findByIdOrFail(secretSanta.eventId);

    const drawn = secretSanta.users.find(user => user.id === participant.drawUserId);
    const participantAttendee = event.attendees.find(attendee => attendee.id === participant.attendeeId);
    const drawnAttendee = event.attendees.find(attendee => attendee.id === drawn?.attendeeId);
    if (!participantAttendee || !drawnAttendee) throw new NotFoundException('Draw not found');

    return {
      title: event.title,
      description: secretSanta.description,
      budget: secretSanta.budget,
      eventDate: event.eventDate,
      participantName: participantAttendee.getFullNameOrPendingEmail(),
      drawnName: drawnAttendee.getFullNameOrPendingEmail(),
    };
  }
}
