import type { ReactNode } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CreateStandaloneSecretSantaPage } from './CreateStandaloneSecretSantaPage';
import { emptySecretSantaForm, secretSantaDrafts } from './secret-santa-draft';

const navigate = vi.fn();
const create = vi.fn();
let search: { resume?: boolean; standalone?: boolean };
let isSignedIn: boolean;

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate, useSearch: () => search }));
vi.mock('../../../hooks/useIsSignedIn', () => ({ useIsSignedIn: () => isSignedIn }));
vi.mock('./useCreateStandaloneSecretSanta', () => ({
  useCreateStandaloneSecretSanta: () => ({ create, isPending: false }),
}));
vi.mock('../../common/PublicPage', () => ({ PublicPage: ({ children }: { children: ReactNode }) => children }));
vi.mock('../../common/RouterLink', () => ({ RouterLink: ({ children }: { children: ReactNode }) => children }));
vi.mock('../CreateSecretSantaFromEventDialog', () => ({
  CreateSecretSantaFromEventDialog: ({ open }: { open: boolean }) => (open ? 'Dans quel évènement ?' : null),
}));

const EVENT_QUESTION = /Le rattacher à un évènement/;
const press = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const titleField = () => screen.queryByLabelText<HTMLInputElement>('Nom');

describe('CreateStandaloneSecretSantaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('scrollTo', vi.fn());
    // Not in jsdom, called by the switch
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
    localStorage.clear();
    search = {};
    isSignedIn = true;
  });

  it('should ask about an event before there is anything to fill', () => {
    render(<CreateStandaloneSecretSantaPage />);

    expect(screen.getByRole('heading', { name: EVENT_QUESTION })).toBeTruthy();
    expect(titleField()).toBeNull();

    press(/^Oui, à un de mes évènements/);

    expect(screen.getByText('Dans quel évènement ?')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should keep what was typed when going back to the question', () => {
    const { rerender } = render(<CreateStandaloneSecretSantaPage />);
    const goTo = (next: typeof search) => {
      expect(navigate).toHaveBeenLastCalledWith({ to: '/secret-santas/new', search: next, replace: true });
      search = next;
      rerender(<CreateStandaloneSecretSantaPage />);
    };

    press(/^Non, juste un Secret Santa/);
    goTo({ standalone: true });
    fireEvent.input(titleField() as HTMLInputElement, { target: { value: 'Noël des cousins' } });

    press(/Retour/);
    goTo({});
    expect(titleField()).toBeNull();

    press(/^Non, juste un Secret Santa/);
    goTo({ standalone: true });
    expect(titleField()?.value).toBe('Noël des cousins');
  });

  it('should open on the form without an account, which has no event', () => {
    isSignedIn = false;
    render(<CreateStandaloneSecretSantaPage />);

    expect(titleField()).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Retour/ })).toBeNull();
  });

  it('should show the form again when it could not be sent after the sign-up', () => {
    secretSantaDrafts.save({ ...emptySecretSantaForm(), title: '' });
    search = { resume: true };
    render(<CreateStandaloneSecretSantaPage />);

    expect(create).not.toHaveBeenCalled();
    expect(titleField()).toBeTruthy();
  });
});
