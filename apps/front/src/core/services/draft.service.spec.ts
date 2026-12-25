import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { DraftService } from './draft.service';

describe('DraftService', () => {
  const drafts = new DraftService('test', z.object({ title: z.string() }));

  beforeEach(() => localStorage.clear());

  it('gives back what was saved, until it is cleared', () => {
    drafts.save({ title: 'Noël' });
    expect(drafts.read()).toEqual({ title: 'Noël' });

    drafts.clear();
    expect(drafts.read()).toBeUndefined();
  });

  it.each(['{"title":1}', 'not json'])('ignores a draft it cannot read (%s)', value => {
    localStorage.setItem('wl_draft_test', value);
    expect(drafts.read()).toBeUndefined();
  });
});
