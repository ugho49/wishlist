import { describe, expect, it } from 'vitest';

import { nextCharge } from './reveal-charge';

const run = (seconds: number, input: { charge?: number; holding?: boolean; auto?: boolean }) => {
  let charge = input.charge ?? 0;
  for (let frame = 0; frame < seconds * 60; frame++) {
    charge = nextCharge({ charge, holding: input.holding ?? false, auto: input.auto ?? false, elapsed: 1 / 60 });
  }
  return charge;
};

describe('nextCharge', () => {
  it('should open the bauble once it was held long enough, not before', () => {
    expect(run(1, { holding: true })).toBeLessThan(1);
    expect(run(2, { holding: true })).toBe(1);
  });

  it('should lose the charge when it is let go, down to nothing', () => {
    expect(run(0.3, { charge: 0.8 })).toBeLessThan(0.8);
    expect(run(2, { charge: 0.8 })).toBe(0);
  });

  it('should go to the end by itself, even if nothing holds it', () => {
    expect(run(1.2, { auto: true })).toBe(1);
  });
});
