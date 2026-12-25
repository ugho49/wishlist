import type { EventId, UserId, WishlistId } from '@wishlist/common';
import type { ItemDigestReceiptRepository } from '../../domain/repository/item-digest-receipt.repository';
import type { NewItemNotificationRow, WishlistItemRepository } from '../../domain/repository/wishlist-item.repository';

import { uuid } from '@wishlist/common';
import { DateTime } from 'luxon';

import { createMock } from '../../../../test-utils/mocks';
import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { NotifyNewItemsUseCase } from './notify-new-items.use-case';
import { beforeEach, describe, expect, it, mock } from 'bun:test';

const now = DateTime.fromISO('2026-11-03T08:00:00.000Z');
const digestDate = '2026-11-03';

describe('NotifyNewItemsUseCase', () => {
  const itemRepository = createMock<WishlistItemRepository>();
  const receiptRepository = createMock<ItemDigestReceiptRepository>();
  const notifier = createMock<Notifier>();
  /** The email of the n-th notification, as the recipient gets it. */
  const sentMail = (index: number) => {
    const notification = notifier.notify.mock.calls[index]?.[0];
    return notification && { ...notification.mail, to: notification.recipient.email };
  };
  const frontendRoutes = createMock<FrontendRoutesService>({
    routes: {
      wishlist: { byId: (id: string) => `https://app/wishlists/${id}` },
      event: { list: () => 'https://app/events' },
    },
  } as never);

  let useCase: NotifyNewItemsUseCase;

  beforeEach(() => {
    mock.clearAllMocks();
    itemRepository.findNewItemNotifications.mockResolvedValue([]);
    receiptRepository.claim.mockResolvedValue(true);
    useCase = new NotifyNewItemsUseCase(itemRepository, receiptRepository, notifier, frontendRoutes);
  });

  it('should do nothing when there are no new items', async () => {
    await useCase.execute(now);

    expect(notifier.notify).not.toHaveBeenCalled();
    expect(receiptRepository.claim).not.toHaveBeenCalled();
  });

  it('should send one recap with two lists of the same event', async () => {
    const recipientId = uuid() as UserId;
    const eventId = uuid() as EventId;
    const firstWishlistId = uuid() as WishlistId;
    const secondWishlistId = uuid() as WishlistId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({
        recipientUserId: recipientId,
        recipientEmail: 'jean@test.fr',
        eventId,
        eventTitle: 'Noël',
        wishlistId: firstWishlistId,
        wishlistTitle: 'Liste Toto',
        ownerName: 'Marie',
        nbNewItems: 2,
      }),
      notificationRow({
        recipientUserId: recipientId,
        recipientEmail: 'jean@test.fr',
        eventId,
        eventTitle: 'Noël',
        wishlistId: secondWishlistId,
        wishlistTitle: 'Liste Tata',
        ownerName: 'Paul',
        nbNewItems: 1,
      }),
    ]);

    await useCase.execute(now);

    expect(notifier.notify).toHaveBeenCalledTimes(1);
    expect(sentMail(0)).toMatchObject({
      to: 'jean@test.fr',
      subject: 'Nouveautés sur les listes',
      template: MailTemplate.NEW_ITEMS_REMINDER,
      idempotencyKey: `new-items/${recipientId}/${digestDate}`,
      context: {
        updates: [
          {
            ownerName: 'Marie',
            wishlistTitle: 'Liste Toto',
            wishlistUrl: `https://app/wishlists/${firstWishlistId}`,
            nbItems: 2,
            eventTitles: ['Noël'],
          },
          {
            ownerName: 'Paul',
            wishlistTitle: 'Liste Tata',
            wishlistUrl: `https://app/wishlists/${secondWishlistId}`,
            nbItems: 1,
            eventTitles: ['Noël'],
          },
        ],
      },
    });
    expect(receiptRepository.claim).toHaveBeenCalledWith({ userId: recipientId, digestDate });
  });

  it('should send one mail when the same list is linked to two events', async () => {
    const recipientId = uuid() as UserId;
    const wishlistId = uuid() as WishlistId;
    const christmasId = uuid() as EventId;
    const birthdayId = uuid() as EventId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({
        recipientUserId: recipientId,
        recipientEmail: 'jean@test.fr',
        wishlistId,
        wishlistTitle: 'Liste Marie',
        ownerName: 'Marie',
        nbNewItems: 3,
        eventId: christmasId,
        eventTitle: 'Noël',
      }),
      notificationRow({
        recipientUserId: recipientId,
        recipientEmail: 'jean@test.fr',
        wishlistId,
        wishlistTitle: 'Liste Marie',
        ownerName: 'Marie',
        nbNewItems: 3,
        eventId: christmasId,
        eventTitle: 'Noël',
      }),
      notificationRow({
        recipientUserId: recipientId,
        recipientEmail: 'jean@test.fr',
        wishlistId,
        wishlistTitle: 'Liste Marie',
        ownerName: 'Marie',
        nbNewItems: 3,
        eventId: birthdayId,
        eventTitle: 'Anniversaire',
      }),
    ]);

    await useCase.execute(now);

    expect(notifier.notify).toHaveBeenCalledTimes(1);
    expect(sentMail(0)).toMatchObject({
      to: 'jean@test.fr',
      subject: 'Marie a ajouté des souhaits',
      context: {
        updates: [
          {
            ownerName: 'Marie',
            wishlistTitle: 'Liste Marie',
            wishlistUrl: `https://app/wishlists/${wishlistId}`,
            nbItems: 3,
            eventTitles: ['Noël', 'Anniversaire'],
          },
        ],
      },
    });
  });

  it('should only mention events the recipient attends', async () => {
    const wishlistId = uuid() as WishlistId;
    const jeanId = uuid() as UserId;
    const paulId = uuid() as UserId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({
        recipientUserId: jeanId,
        recipientEmail: 'jean@test.fr',
        wishlistId,
        ownerName: 'Marie',
        eventTitle: 'Noël',
      }),
      notificationRow({
        recipientUserId: jeanId,
        recipientEmail: 'jean@test.fr',
        wishlistId,
        ownerName: 'Marie',
        eventTitle: 'Anniversaire',
      }),
      notificationRow({
        recipientUserId: paulId,
        recipientEmail: 'paul@test.fr',
        wishlistId,
        ownerName: 'Marie',
        eventTitle: 'Noël',
      }),
    ]);

    await useCase.execute(now);

    expect(notifier.notify).toHaveBeenCalledTimes(2);
    expect(sentMail(0)).toMatchObject({
      to: 'jean@test.fr',
      context: { updates: [{ eventTitles: ['Noël', 'Anniversaire'] }] },
    });
    expect(sentMail(1)).toMatchObject({
      to: 'paul@test.fr',
      context: { updates: [{ eventTitles: ['Noël'] }] },
    });
  });

  describe('with past events', () => {
    it('should only mention the events still ahead when the list is linked to a past one', async () => {
      const recipientId = uuid() as UserId;
      const wishlistId = uuid() as WishlistId;
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({
          recipientUserId: recipientId,
          wishlistId,
          ownerName: 'Marie',
          eventTitle: 'Anniversaire de Marie',
          eventDate: '2026-11-02',
        }),
        notificationRow({
          recipientUserId: recipientId,
          wishlistId,
          ownerName: 'Marie',
          eventTitle: 'Noël',
          eventDate: '2026-12-25',
        }),
      ]);

      await useCase.execute(now);

      expect(notifier.notify).toHaveBeenCalledTimes(1);
      expect(sentMail(0)).toMatchObject({
        context: { updates: [{ ownerName: 'Marie', eventTitles: ['Noël'] }] },
      });
    });

    it('should keep an event happening on the digest day', async () => {
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({ eventTitle: 'Anniversaire de Marie', eventDate: digestDate }),
      ]);

      await useCase.execute(now);

      expect(notifier.notify).toHaveBeenCalledTimes(1);
      expect(sentMail(0)).toMatchObject({
        context: { updates: [{ eventTitles: ['Anniversaire de Marie'] }] },
      });
    });

    it('should drop a list whose shared events are all over', async () => {
      const recipientId = uuid() as UserId;
      const paulWishlistId = uuid() as WishlistId;
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({
          recipientUserId: recipientId,
          ownerName: 'Marie',
          wishlistTitle: 'Liste Marie',
          eventTitle: 'Anniversaire de Marie',
          eventDate: '2026-11-02',
        }),
        notificationRow({
          recipientUserId: recipientId,
          wishlistId: paulWishlistId,
          ownerName: 'Paul',
          wishlistTitle: 'Liste Paul',
          eventTitle: 'Noël',
          eventDate: '2026-12-25',
        }),
      ]);

      await useCase.execute(now);

      expect(notifier.notify).toHaveBeenCalledTimes(1);
      expect(sentMail(0)).toMatchObject({
        subject: 'Paul a ajouté des souhaits',
        context: { updates: [{ wishlistTitle: 'Liste Paul' }] },
      });
      expect((sentMail(0)?.context as { updates: unknown[] } | undefined)?.updates).toHaveLength(1);
    });

    it('should not email a recipient when every new item belongs to past events', async () => {
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({ eventTitle: 'Anniversaire de Marie', eventDate: '2026-11-02' }),
      ]);

      await useCase.execute(now);

      expect(notifier.notify).not.toHaveBeenCalled();
      expect(receiptRepository.claim).not.toHaveBeenCalled();
    });

    it('should resolve the digest day in Paris time', async () => {
      // 23:30 UTC on Nov 2 is already Nov 3 in Paris: the Nov 2 event is over.
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({ eventTitle: 'Anniversaire de Marie', eventDate: '2026-11-02' }),
      ]);

      await useCase.execute(DateTime.fromISO('2026-11-02T23:30:00.000Z'));

      expect(notifier.notify).not.toHaveBeenCalled();
    });
  });

  describe('push message', () => {
    it('should send the digest as a new items notification of the recipient, linking the list', async () => {
      const recipientId = uuid() as UserId;
      const wishlistId = uuid() as WishlistId;
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({
          recipientUserId: recipientId,
          recipientEmail: 'jean@test.fr',
          wishlistId,
          wishlistTitle: 'Liste Marie',
          ownerName: 'Marie',
          nbNewItems: 3,
        }),
      ]);

      await useCase.execute(now);

      expect(notifier.notify.mock.calls[0]?.[0]).toMatchObject({
        type: NotificationType.NEW_ITEMS,
        recipient: { email: 'jean@test.fr', userId: recipientId },
        push: {
          title: 'Marie a ajouté des souhaits',
          body: '3 nouveaux souhaits sur « Liste Marie ».',
          url: `https://app/wishlists/${wishlistId}`,
          tag: 'new-items',
        },
      });
    });

    it('should sum the items of several lists and link the events', async () => {
      const recipientId = uuid() as UserId;
      itemRepository.findNewItemNotifications.mockResolvedValueOnce([
        notificationRow({
          recipientUserId: recipientId,
          wishlistTitle: 'Liste Toto',
          ownerName: 'Marie',
          nbNewItems: 1,
        }),
        notificationRow({
          recipientUserId: recipientId,
          wishlistId: uuid() as WishlistId,
          wishlistTitle: 'Liste Tata',
          ownerName: 'Paul',
          nbNewItems: 1,
        }),
      ]);

      await useCase.execute(now);

      expect(notifier.notify.mock.calls[0]?.[0].push).toEqual({
        title: 'Nouveautés sur les listes',
        body: '2 nouveaux souhaits sur 2 listes : Liste Toto, Liste Tata.',
        url: 'https://app/events',
        tag: 'new-items',
      });
    });
  });

  it('should exclude the recipient own list from the recap', async () => {
    const marieId = uuid() as UserId;
    const paulWishlistId = uuid() as WishlistId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({
        recipientUserId: marieId,
        recipientEmail: 'marie@test.fr',
        ownerId: marieId,
        ownerName: 'Marie',
        wishlistTitle: 'Liste Marie',
      }),
      notificationRow({
        recipientUserId: marieId,
        recipientEmail: 'marie@test.fr',
        wishlistId: paulWishlistId,
        ownerName: 'Paul',
        wishlistTitle: 'Liste Paul',
        nbNewItems: 1,
      }),
    ]);

    await useCase.execute(now);

    expect(notifier.notify).toHaveBeenCalledTimes(1);
    expect(sentMail(0)).toMatchObject({
      to: 'marie@test.fr',
      subject: 'Paul a ajouté des souhaits',
      context: {
        updates: [
          {
            ownerName: 'Paul',
            wishlistTitle: 'Liste Paul',
            wishlistUrl: `https://app/wishlists/${paulWishlistId}`,
            nbItems: 1,
          },
        ],
      },
    });
  });

  it('should not email a recipient when only their own list changed', async () => {
    const ownerId = uuid() as UserId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({ recipientUserId: ownerId, recipientEmail: 'marie@test.fr', ownerId }),
    ]);

    await useCase.execute(now);

    expect(notifier.notify).not.toHaveBeenCalled();
    expect(receiptRepository.claim).not.toHaveBeenCalled();
  });

  it('should send one email per recipient', async () => {
    const wishlistId = uuid() as WishlistId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({
        recipientUserId: uuid() as UserId,
        recipientEmail: 'jean@test.fr',
        wishlistId,
        ownerName: 'Marie',
      }),
      notificationRow({
        recipientUserId: uuid() as UserId,
        recipientEmail: 'paul@test.fr',
        wishlistId,
        ownerName: 'Marie',
      }),
    ]);

    await useCase.execute(now);

    expect(notifier.notify).toHaveBeenCalledTimes(2);
    expect(sentMail(0)).toMatchObject({ to: 'jean@test.fr' });
    expect(sentMail(1)).toMatchObject({ to: 'paul@test.fr' });
  });

  it('should skip a recipient whose digest was already claimed', async () => {
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([notificationRow()]);
    receiptRepository.claim.mockResolvedValueOnce(false);

    await useCase.execute(now);

    expect(notifier.notify).not.toHaveBeenCalled();
    expect(receiptRepository.release).not.toHaveBeenCalled();
  });

  it('should release the claim when enqueueing the mail fails', async () => {
    const recipientId = uuid() as UserId;
    itemRepository.findNewItemNotifications.mockResolvedValueOnce([
      notificationRow({ recipientUserId: recipientId, recipientEmail: 'jean@test.fr' }),
    ]);
    notifier.notify.mockRejectedValueOnce(new Error('queue down'));

    await useCase.execute(now);

    expect(receiptRepository.release).toHaveBeenCalledWith({ userId: recipientId, digestDate });
  });

  it('should swallow errors from fetching new items', async () => {
    itemRepository.findNewItemNotifications.mockRejectedValueOnce(new Error('db down'));

    await expect(useCase.execute(now)).resolves.toBeUndefined();
    expect(notifier.notify).not.toHaveBeenCalled();
  });
});

function notificationRow(overrides: Partial<NewItemNotificationRow> = {}): NewItemNotificationRow {
  return {
    wishlistId: uuid() as WishlistId,
    wishlistTitle: 'Liste',
    ownerId: uuid() as UserId,
    ownerName: 'Jean',
    nbNewItems: 2,
    eventId: uuid() as EventId,
    eventTitle: 'Noël',
    eventDate: '2026-12-25',
    recipientUserId: uuid() as UserId,
    recipientEmail: 'jean@test.fr',
    ...overrides,
  };
}
