type Reservable = { isReserved: boolean; isReservedByMe: boolean };

const rank = (item: Reservable) => {
  if (item.isReservedByMe) return 0;
  return item.isReserved ? 2 : 1;
};

/** The gifts of the guest first, then what is still free; what others offer goes last. */
export const sortPublicItems = <T extends Reservable>(items: T[]): T[] => items.toSorted((a, b) => rank(a) - rank(b));

/** The shop a link goes to, such as `amazon.fr`. */
export const shopName = (url: string): string | undefined => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
};
