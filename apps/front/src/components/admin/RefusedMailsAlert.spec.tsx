import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { RefusedMailsAlert } from './RefusedMailsAlert';

describe('RefusedMailsAlert', () => {
  afterEach(cleanup);

  it('shows nothing while every email leaves', () => {
    render(<RefusedMailsAlert waitingCount={0} lostCount={0} />);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('counts the emails that wait and those that are lost', () => {
    render(<RefusedMailsAlert waitingCount={12} lostCount={1} />);

    const { textContent } = screen.getByRole('alert');
    expect(textContent).toContain('12 emails en attente');
    expect(textContent).toContain('1 email perdu ces 7 derniers jours');
  });

  it('only tells about the ones there are', () => {
    render(<RefusedMailsAlert waitingCount={1} lostCount={0} />);

    const { textContent } = screen.getByRole('alert');
    expect(textContent).toContain('1 email en attente');
    expect(textContent).not.toContain('perdu');
  });
});
