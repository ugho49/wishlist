import type { UserId } from '@wishlist/common';
import type { NewsEdition } from '../news-edition';

export type NewsRecipient = { userId: UserId; email: string };

export interface NewsRepository {
  /**
   * Who the edition is for and has not received it: the enabled accounts whose address is proven, that existed before
   * its news and did not turn the news off. The last seen come first, as their addresses are the surest to work.
   */
  findRecipients(params: { edition: NewsEdition; limit: number }): Promise<NewsRecipient[]>;
  countRecipients(edition: NewsEdition): Promise<{ received: number; remaining: number }>;
  /** False when this user already received the edition. */
  claim(params: { userId: UserId; edition: NewsEdition }): Promise<boolean>;
  release(params: { userId: UserId; edition: NewsEdition }): Promise<void>;
}
