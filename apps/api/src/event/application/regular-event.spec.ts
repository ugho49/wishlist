import { ForbiddenException } from '@znight/http';

import { EventBuilder } from '../../../test-utils/builders/event.builder';
import { assertRegularEvent } from './regular-event';

describe('assertRegularEvent', () => {
  it('should let the actions of the events go on for an event', () => {
    expect(() => assertRegularEvent(new EventBuilder().build())).not.toThrow();
  });

  it('should close them to the hidden event of a standalone secret santa', () => {
    expect(() => assertRegularEvent(new EventBuilder().asStandaloneSecretSanta().build())).toThrow(ForbiddenException);
  });
});
