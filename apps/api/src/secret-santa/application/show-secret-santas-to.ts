import type { ICurrentUser } from '@wishlist/common';
import type { EventRepository } from '../../event/domain/repository/event.repository';
import type { SecretSanta } from '../domain/model/secret-santa.model';

/** Each Secret Santa in full for whoever organizes it, and without the organizer's part for the others. */
export async function showSecretSantasTo(params: {
  currentUser: ICurrentUser;
  secretSantas: SecretSanta[];
  eventRepository: EventRepository;
}): Promise<SecretSanta[]> {
  const { currentUser, secretSantas, eventRepository } = params;
  if (secretSantas.length === 0) return [];

  const events = await eventRepository.findByIds(secretSantas.map(({ eventId }) => eventId));
  const organized = new Set(events.filter(event => event.canEdit(currentUser)).map(({ id }) => id));

  return secretSantas.map(secretSanta =>
    organized.has(secretSanta.eventId) ? secretSanta : secretSanta.asSeenByParticipant(),
  );
}
