import * as gql from '../../gql';
import { MUTATION_EVENTS, mutationEvent, shopOf } from './mutation-events';

describe('mutationEvent', () => {
  it('should only know mutations that exist: a renamed one would no longer be measured', () => {
    const unknown = Object.keys(MUTATION_EVENTS).filter(name => !(`use${name}Mutation` in gql));

    expect(unknown).toEqual([]);
  });

  it('should say what an item is made of, never what it is', () => {
    const input = {
      wishlistId: 'abc',
      name: 'Un vélo',
      description: 'Le bleu',
      url: 'https://www.decathlon.fr/p/velo-bleu?id=12',
      score: 4,
    };

    expect(mutationEvent('CreateItem', { input }, { createItem: { __typename: 'Item' } })).toEqual({
      name: 'item_added',
      properties: { shop: 'decathlon.fr', has_link: true, has_picture: false, has_details: true, has_score: true },
    });
  });

  it.each([
    [true, 'signed_up'],
    [false, 'logged_in'],
  ])('should tell a sign-up from a login with Google (new account: %s)', (newUserCreated, name) => {
    const data = { loginWithGoogle: { __typename: 'LoginWithGoogleOutput', newUserCreated } };

    expect(mutationEvent('AuthLoginWithGoogle', {}, data)).toEqual({ name, properties: { method: 'google' } });
  });

  it.each([
    [{ __typename: 'BusinessRuleRejection', code: 'ITEM_ALREADY_RESERVED' }, 'ITEM_ALREADY_RESERVED'],
    [{ __typename: 'ValidationRejection' }, 'ValidationRejection'],
  ])('should measure a refusal with its reason: %o', (result, reason) => {
    expect(mutationEvent('ToggleItem', { reserved: true }, { toggleItem: result })).toEqual({
      name: 'action_refused',
      properties: { action: 'ToggleItem', reason },
    });
  });

  it('should ignore the other mutations, and the refusals of the admin', () => {
    expect(mutationEvent('UpdateUserProfile', {}, { updateUserProfile: { __typename: 'User' } })).toBeUndefined();
    expect(mutationEvent('AdminDeleteUser', {}, { x: { __typename: 'ForbiddenRejection' } })).toBeUndefined();
    expect(mutationEvent('CreateItem', {}, undefined)).toBeUndefined();
  });
});

describe('shopOf', () => {
  it.each([
    ['https://www.fnac.com/a12/livre', 'fnac.com'],
    ['pas une adresse', undefined],
    ['', undefined],
    [null, undefined],
  ])('should turn %s into %s', (url, shop) => {
    expect(shopOf(url)).toBe(shop);
  });
});
