import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { PageMain } from '../common/PageMain';
import { ConfirmDialog } from './confirm-dialog';
import { Dialog } from './dialog';

const Page = () => {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  return (
    <PageMain>
      <button type="button" onClick={() => setOpen(true)}>
        Modifier
      </button>
      {deleted ? null : (
        <button type="button" onClick={() => setConfirming(true)}>
          Supprimer
        </button>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title="Modifier le souhait">
        <input autoFocus aria-label="Nom" />
      </Dialog>
      <ConfirmDialog
        open={confirming}
        title="Supprimer ?"
        text="Pour de bon"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setDeleted(true);
        }}
      />
    </PageMain>
  );
};

const press = (name: string) => {
  const button = screen.getByRole('button', { name });
  act(() => button.focus());
  fireEvent.click(button);
  return button;
};

describe('focus after a window', () => {
  afterEach(cleanup);

  it('comes back to the button that opened it, even when a field had taken it', async () => {
    render(<Page />);
    const opener = press('Modifier');
    expect(document.activeElement).toBe(screen.getByLabelText('Nom'));

    fireEvent.keyDown(screen.getByLabelText('Nom'), { key: 'Escape' });

    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('comes back to the button after a confirmation that is cancelled', async () => {
    render(<Page />);
    const opener = press('Supprimer');

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('goes to the content of the page when the button is gone', async () => {
    render(<Page />);
    press('Supprimer');

    fireEvent.click(screen.getByRole('button', { name: 'Oui' }));

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')));
  });
});
