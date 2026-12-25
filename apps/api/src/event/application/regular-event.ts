import type { Event } from '../domain/model/event.model';

import { ForbiddenException } from '@znight/http';

/**
 * Closes an action of the events to the hidden event of a standalone Secret Santa. The Secret Santa has its own actions
 * for its participants, their lists and its deletion: these would leave them out of step with the draw. Only its name
 * and its day are changed like those of an event.
 */
export function assertRegularEvent(event: Event): void {
  if (event.isStandaloneSecretSanta()) {
    throw new ForbiddenException('This action is not available for a standalone secret santa');
  }
}
