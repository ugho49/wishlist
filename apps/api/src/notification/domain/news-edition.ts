export type NewsEdition = {
  id: string;
  /** Subject of its email, title of its push. */
  subject: string;
  /** When its news went live: whoever signed up later has never known the app without them. */
  releasedAt: Date;
};

/** The edition that the admins can send. The next one gets a new id: the receipts of this one stay. */
export const CURRENT_NEWS_EDITION: NewsEdition = {
  id: '2026-12',
  subject: 'Wishlist fait peau neuve',
  releasedAt: new Date('2026-12-25T02:07:00+01:00'),
};
