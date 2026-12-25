import type { PropsWithChildren } from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { z } from 'zod';

import { DraftService } from '../core/services/draft.service';
import { useDraftedForm } from './useDraftedForm';

const drafts = new DraftService('test', z.object({ title: z.string() }));
const schema = z.object({ title: z.string().min(1) });
const create = vi.fn<(form: { title: string }) => Promise<void>>();

function renderForm({ signedIn, resume = false }: { signedIn: boolean; resume?: boolean }) {
  const store = configureStore({ reducer: { auth: () => ({ accessToken: signedIn ? 'token' : undefined }) } });
  const wrapper = ({ children }: PropsWithChildren) => <Provider store={store}>{children}</Provider>;

  return renderHook(() => useDraftedForm({ drafts, schema, emptyForm: () => ({ title: '' }), resume, create }), {
    wrapper,
  });
}

describe('useDraftedForm', () => {
  beforeEach(() => {
    localStorage.clear();
    create.mockReset();
    create.mockResolvedValue(undefined);
  });

  it('should keep what a visitor types, before anything is sent', () => {
    const { result } = renderForm({ signedIn: false });

    act(() => result.current.form.setValue('title', 'Noël'));

    expect(drafts.read()).toEqual({ title: 'Noël' });
    expect(renderForm({ signedIn: true }).result.current.form.getValues()).toEqual({ title: 'Noël' });
  });

  it('should not keep anything for someone signed in', () => {
    const { result } = renderForm({ signedIn: true });

    act(() => result.current.form.setValue('title', 'Noël'));

    expect(drafts.read()).toBeUndefined();
  });

  it('should send the draft once, back from signing up', async () => {
    drafts.save({ title: 'Noël' });

    const { result } = renderForm({ signedIn: true, resume: true });

    expect(result.current.resuming).toBe(true);
    await waitFor(() => expect(result.current.resuming).toBe(false));
    expect(create.mock.calls).toEqual([[{ title: 'Noël' }]]);
  });

  it('should show a draft that is not complete instead of sending it', () => {
    drafts.save({ title: '' });

    const { result } = renderForm({ signedIn: true, resume: true });

    expect(result.current.resuming).toBe(false);
    expect(create).not.toHaveBeenCalled();
  });
});
