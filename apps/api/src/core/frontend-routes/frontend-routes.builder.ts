import type { EventId, WishlistId } from '@wishlist/common';

export const frontendRoutesBuilder = (baseUrl: string) => ({
  home: () => baseUrl,
  privacy: () => `${baseUrl}/privacy`,
  terms: () => `${baseUrl}/terms`,
  wishlist: {
    byId: (wishlistId: WishlistId) => `${baseUrl}/wishlists/${wishlistId}`,
    create: () => `${baseUrl}/wishlists/new`,
    /** Without an event, shared by its link. */
    createPublic: () => `${baseUrl}/lists/new`,
  },
  event: {
    list: () => `${baseUrl}/events`,
    byId: (eventId: EventId) => `${baseUrl}/events/${eventId}`,
    create: () => `${baseUrl}/events/new`,
  },
  secretSanta: {
    create: () => `${baseUrl}/secret-santas/new`,
    /** A Secret Santa organized on its own has its own page, identified by its event. */
    byEventId: (eventId: EventId) => `${baseUrl}/secret-santas/${eventId}`,
    join: (token: string) => `${baseUrl}/secret-santas/join/${token}`,
    /** Shows the draw of one participant, without an account. */
    draw: (token: string) => `${baseUrl}/secret-santas/draw/${token}`,
  },
  /** Pages that work without an account, from the links at the foot of the emails. */
  stopEmails: {
    /** Someone without an account takes their address back. */
    guest: (token: string) => `${baseUrl}/stop-emails/invitations/${token}`,
    notification: (params: { type: string; token: string }) =>
      `${baseUrl}/stop-emails/notifications/${params.type}/${params.token}`,
  },
  user: {
    register: () => `${baseUrl}/register`,
    notificationSettings: () => `${baseUrl}/user/profile?tab=notifications`,
    resetPassword: (params: { email: string; token: string }) => {
      const url = new URL(`${baseUrl}/forgot-password/renew`);
      url.searchParams.append('email', params.email);
      url.searchParams.append('token', params.token);
      return url.toString();
    },
    /** Only works for who is signed in: whoever receives the email may not be the one who signed up. */
    verifyEmail: (params: { verificationCode: string }) => {
      const url = new URL(`${baseUrl}/verify-email`);
      url.searchParams.append('code', params.verificationCode);
      return url.toString();
    },
    confirmEmailChange: (params: { email: string; token: string }) => {
      const url = new URL(`${baseUrl}/confirm-email-change`);
      url.searchParams.append('email', params.email);
      url.searchParams.append('token', params.token);
      return url.toString();
    },
    refuseEmailChange: (params: { token: string }) => {
      const url = new URL(`${baseUrl}/refuse-email-change`);
      url.searchParams.append('token', params.token);
      return url.toString();
    },
  },
});
