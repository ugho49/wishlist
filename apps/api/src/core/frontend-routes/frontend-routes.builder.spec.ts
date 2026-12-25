import type { EventId, WishlistId } from '@wishlist/common';

import { frontendRoutesBuilder } from './frontend-routes.builder';
import { describe, expect, it } from 'bun:test';

// Written in full: these links are in emails already sent, the frontend must keep answering them.
describe('frontendRoutesBuilder', () => {
  const routes = frontendRoutesBuilder('https://app.test');

  it.each([
    ['home', routes.home(), 'https://app.test'],
    ['a wishlist', routes.wishlist.byId('w1' as WishlistId), 'https://app.test/wishlists/w1'],
    ['a new wishlist', routes.wishlist.create(), 'https://app.test/wishlists/new'],
    ['a new public list', routes.wishlist.createPublic(), 'https://app.test/lists/new'],
    ['the events', routes.event.list(), 'https://app.test/events'],
    ['an event', routes.event.byId('e1' as EventId), 'https://app.test/events/e1'],
    ['a new event', routes.event.create(), 'https://app.test/events/new'],
    ['a Secret Santa', routes.secretSanta.byEventId('e1' as EventId), 'https://app.test/secret-santas/e1'],
    ['the invitation to a Secret Santa', routes.secretSanta.join('tok'), 'https://app.test/secret-santas/join/tok'],
    ['a draw without account', routes.secretSanta.draw('tok'), 'https://app.test/secret-santas/draw/tok'],
    ['a new Secret Santa', routes.secretSanta.create(), 'https://app.test/secret-santas/new'],
    ['the terms', routes.terms(), 'https://app.test/terms'],
    ['the privacy policy', routes.privacy(), 'https://app.test/privacy'],
    ['the removal of a guest', routes.stopEmails.guest('tok'), 'https://app.test/stop-emails/invitations/tok'],
    [
      'the end of a notification',
      routes.stopEmails.notification({ type: 'new_items', token: 'tok' }),
      'https://app.test/stop-emails/notifications/new_items/tok',
    ],
    ['the registration', routes.user.register(), 'https://app.test/register'],
    [
      'the notification settings',
      routes.user.notificationSettings(),
      'https://app.test/user/profile?tab=notifications',
    ],
    [
      'the new password',
      routes.user.resetPassword({ email: 'jean+noel@test.fr', token: 'tok' }),
      'https://app.test/forgot-password/renew?email=jean%2Bnoel%40test.fr&token=tok',
    ],
    [
      'the email verification',
      routes.user.verifyEmail({ verificationCode: '204817' }),
      'https://app.test/verify-email?code=204817',
    ],
    [
      'the email change',
      routes.user.confirmEmailChange({ email: 'jean+noel@test.fr', token: 'tok' }),
      'https://app.test/confirm-email-change?email=jean%2Bnoel%40test.fr&token=tok',
    ],
    [
      'the refusal of an email change',
      routes.user.refuseEmailChange({ token: 'tok' }),
      'https://app.test/refuse-email-change?token=tok',
    ],
  ])('should link to %s', (_, link, expected) => {
    expect(link).toBe(expected);
  });
});
