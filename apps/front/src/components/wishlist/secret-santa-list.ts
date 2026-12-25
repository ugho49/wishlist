import { EventKind } from '../../gql';

/**
 * The Secret Santa a list was made for, when it is only used there. Such a list comes with the Secret Santa: it is not
 * linked to events nor shared by a public link.
 */
export const findListSecretSanta = <T extends { kind: EventKind }>(events: T[]): T | undefined =>
  events.every(({ kind }) => kind === EventKind.SecretSanta) ? events[0] : undefined;
