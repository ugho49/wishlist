export type NewsEdition = {
  id: string;
  /** When its news went live: whoever signed up later has never known the app without them. */
  releasedAt: Date;
};

/** The edition that `scripts/send-news` sends. The next one gets a new id: the receipts of this one stay. */
export const CURRENT_NEWS_EDITION: NewsEdition = {
  id: '2026-12',
  releasedAt: new Date('2026-12-25T02:07:00+01:00'),
};
