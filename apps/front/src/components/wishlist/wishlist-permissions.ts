export type ManagedWishlist = {
  owner: { id: string };
  coOwner?: { id: string } | null;
};

/** The owner, or who manages a shared list with them. */
export const canEditWishlist = (wishlist: ManagedWishlist | undefined, userId: string | undefined): boolean =>
  wishlist !== undefined && userId !== undefined && (wishlist.owner.id === userId || wishlist.coOwner?.id === userId);
