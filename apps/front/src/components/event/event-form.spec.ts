import { DateTime } from 'luxon';

import { emptyEventForm, eventFormSchema, toEventForm, toEventInput } from './event-form';

describe('event form', () => {
  it('asks for a title and a date', () => {
    const result = eventFormSchema.safeParse({ ...emptyEventForm(), title: '   ' });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map(issue => issue.path[0])).toEqual(['title', 'eventDate']);
  });

  it('gives back the event that it was filled with', () => {
    const event = { icon: '🎄', title: 'Noël', description: 'Chez Mamie', eventDate: '2026-12-25' };

    expect(toEventInput(eventFormSchema.parse(toEventForm(event)))).toEqual(event);
  });

  it('sends no description when it is emptied', () => {
    const form = eventFormSchema.parse({
      ...emptyEventForm(),
      title: 'Noël',
      description: '  ',
      eventDate: DateTime.fromISO('2026-12-25'),
    });

    expect(toEventInput(form).description).toBeUndefined();
  });
});
