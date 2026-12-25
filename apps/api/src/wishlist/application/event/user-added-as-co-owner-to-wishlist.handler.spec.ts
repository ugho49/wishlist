import type { Notifier } from '../../../notification/application/notifier';
import type { UserRepository } from '../../../user/domain/repository/user.repository';

import { UserBuilder } from '../../../../test-utils/builders/user.builder';
import { WishlistBuilder } from '../../../../test-utils/builders/wishlist.builder';
import { createFrontendRoutes } from '../../../../test-utils/frontend-routes';
import { createMock } from '../../../../test-utils/mocks';
import { UserAddedAsCoOwnerToWishlistEvent } from '../../domain/event/user-added-as-co-owner-to-wishlist.event';
import { UserAddedAsCoOwnerToWishlistHandler } from './user-added-as-co-owner-to-wishlist.handler';
import { describe, expect, it } from 'bun:test';

describe('UserAddedAsCoOwnerToWishlistHandler', () => {
  const notifier = createMock<Notifier>();
  const userRepository = createMock<UserRepository>();
  const handler = new UserAddedAsCoOwnerToWishlistHandler(notifier, userRepository, createFrontendRoutes());

  it('should link the co-owner to the wishlist', async () => {
    const coOwner = new UserBuilder().withEmail('lea@test.fr').build();
    const wishlist = new WishlistBuilder().build();
    userRepository.findByIdOrFail.mockResolvedValue(new UserBuilder().build());

    await handler.handle(new UserAddedAsCoOwnerToWishlistEvent({ wishlist, coOwner }));

    const notification = notifier.notify.mock.calls[0]?.[0];
    const link = `https://app.test/wishlists/${wishlist.id}`;
    expect(notification?.recipient).toEqual({ email: 'lea@test.fr', userId: coOwner.id });
    expect(notification?.mail.context).toMatchObject({ wishlistTitle: wishlist.title, wishlistUrl: link });
    expect(notification?.push.url).toBe(link);
  });
});
