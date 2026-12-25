import type { ComponentProps, ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode } from '../../gql';
import { VerifyEmailPage } from './VerifyEmailPage';

const verifyEmail = vi.fn();
const sendEmailVerification = vi.fn();
const patchCurrentUser = vi.fn();
const navigate = vi.fn();
const addToast = vi.fn();
let isEmailVerified: boolean;

vi.mock('../../gql', async importOriginal => ({
  ...(await importOriginal<typeof import('../../gql')>()),
  useVerifyEmailMutation: () => ({ mutateAsync: verifyEmail }),
  useSendEmailVerificationMutation: () => ({ mutateAsync: sendEmailVerification, isPending: false }),
}));
vi.mock('../../hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ email: 'lea@test.fr', isEmailVerified }),
  usePatchCurrentUser: () => patchCurrentUser,
}));
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ addToast }) }));
vi.mock('../common/Logo', () => ({ Logo: () => null }));
vi.mock('../common/RouterLink', () => ({
  RouterLink: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));

const open = (props: ComponentProps<typeof VerifyEmailPage> = {}) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VerifyEmailPage {...props} />
    </QueryClientProvider>,
  );
const type = (value: string) => fireEvent.input(screen.getByLabelText('Code reçu par email'), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('VerifyEmailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isEmailVerified = false;
    verifyEmail.mockResolvedValue({ verifyEmail: { __typename: 'CurrentUser', id: '1', isEmailVerified: true } });
  });

  it('confirms the address, then goes back to what they were doing', async () => {
    open({ redirectUrl: '/lists/abc?reserve=1' });
    type('204 817');
    press('Confirmer');

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledExactlyOnceWith({ href: '/lists/abc?reserve=1', replace: true }),
    );
    expect(verifyEmail).toHaveBeenCalledExactlyOnceWith({ input: { verificationCode: '204817' } });
    expect(patchCurrentUser).toHaveBeenCalledExactlyOnceWith({ isEmailVerified: true });
  });

  it('only sends 6 digits, and tells when they are not the right ones', async () => {
    open();
    type('2048');
    press('Confirmer');
    expect(await screen.findByText('Le code compte 6 chiffres')).toBeDefined();
    expect(verifyEmail).not.toHaveBeenCalled();

    verifyEmail.mockResolvedValueOnce({
      verifyEmail: { __typename: 'BusinessRuleRejection', code: BusinessRuleCode.InvalidVerificationCode },
    });
    type('000000');
    press('Confirmer');
    expect(await screen.findByText("Ce code n'est pas le bon, ou il n'est plus valable")).toBeDefined();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('uses the code of the link once, without a tap', async () => {
    const { rerender } = open({ code: '204817' });
    await waitFor(() => expect(navigate).toHaveBeenCalledExactlyOnceWith({ href: '/', replace: true }));

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <VerifyEmailPage code="204817" />
      </QueryClientProvider>,
    );
    expect(verifyEmail).toHaveBeenCalledOnce();
  });

  it('can wait, without asking again for what needs the address', () => {
    open({ redirectUrl: '/lists/abc?reserve=1', laterUrl: '/lists/abc' });
    press('Plus tard');

    expect(navigate).toHaveBeenCalledExactlyOnceWith({ href: '/lists/abc', replace: true });
  });

  it('sends a new code', async () => {
    sendEmailVerification.mockResolvedValueOnce({ sendEmailVerification: { __typename: 'VoidOutput' } });
    open();
    press('Recevoir un nouveau code');

    await waitFor(() =>
      expect(addToast).toHaveBeenCalledExactlyOnceWith({
        message: 'Un nouveau code vient de partir',
        variant: 'success',
      }),
    );
  });

  it('leads on once the address is confirmed from another tab', () => {
    isEmailVerified = true;
    open({ code: '204817', redirectUrl: '/welcome' });
    press('Continuer');

    expect(verifyEmail).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ href: '/welcome', replace: true });
  });
});
