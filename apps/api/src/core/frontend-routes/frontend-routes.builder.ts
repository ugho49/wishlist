import type { EventId, WishlistId } from '@wishlist/common';

export const frontendRoutesBuilder = (baseUrl: string) => ({
  home: () => baseUrl,
  wishlist: {
    byId: (wishlistId: WishlistId) => `${baseUrl}/wishlists/${wishlistId}`,
    create: () => `${baseUrl}/wishlists/new`,
  },
  event: {
    list: () => `${baseUrl}/events`,
    byId: (eventId: EventId) => `${baseUrl}/events/${eventId}`,
    create: () => `${baseUrl}/events/new`,
  },
  secretSanta: {
    /** A Secret Santa organized on its own has its own page, identified by its event. */
    byEventId: (eventId: EventId) => `${baseUrl}/secret-santas/${eventId}`,
    join: (token: string) => `${baseUrl}/secret-santas/join/${token}`,
    /** Shows the draw of one participant, without an account. */
    draw: (token: string) => `${baseUrl}/secret-santas/draw/${token}`,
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
