import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BusinessRuleCode, ConnectionError } from '../gql';
import { useSettle } from './useSettle';

const addToast = vi.fn();
vi.mock('./useToast', () => ({ useToast: () => ({ addToast }) }));

type Result =
  | { __typename: 'Event'; id: string }
  | { __typename: 'NotFoundRejection' }
  | { __typename: 'BusinessRuleRejection'; code: BusinessRuleCode };

const answer = (createEvent: Result) => Promise.resolve({ createEvent });
const settle = () => renderHook(() => useSettle()).result.current;

describe('useSettle', () => {
  beforeEach(() => {
    addToast.mockReset();
  });

  it('answers what the API returned, with the success message', async () => {
    const created = await settle()(answer({ __typename: 'Event', id: '1' }), {
      success: event => `Créé : ${event.id}`,
    });

    expect(created).toEqual({ __typename: 'Event', id: '1' });
    expect(addToast).toHaveBeenCalledExactlyOnceWith({ message: 'Créé : 1', variant: 'success' });
  });

  it('says nothing without a success message', async () => {
    await settle()(answer({ __typename: 'Event', id: '1' }));

    expect(addToast).not.toHaveBeenCalled();
  });

  it('explains a rejection and answers nothing', async () => {
    const created = await settle()(answer({ __typename: 'NotFoundRejection' }), { success: 'Créé' });

    expect(created).toBeUndefined();
    expect(addToast).toHaveBeenCalledExactlyOnceWith({
      message: "Cette ressource n'existe pas ou a été supprimée",
      variant: 'error',
    });
  });

  it('prefers the words of the screen, by code then by type', async () => {
    const messages = { [BusinessRuleCode.RateLimited]: 'Doucement', BusinessRuleRejection: 'Refusé' };
    await settle()(answer({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }), { messages });
    await settle()(answer({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.EventFinished }), { messages });

    expect(addToast.mock.calls.map(([toast]) => toast.message)).toEqual(['Doucement', 'Refusé']);
  });

  it('never throws when the network fails', async () => {
    const created = await settle()<Result>(Promise.reject(new ConnectionError('offline')));

    expect(created).toBeUndefined();
    expect(addToast).toHaveBeenCalledExactlyOnceWith({
      message: expect.stringContaining('Connexion impossible'),
      variant: 'error',
    });
  });
});
