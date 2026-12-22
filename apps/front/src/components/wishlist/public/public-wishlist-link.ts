export const publicWishlistUrl = (token: string) => `${window.location.origin}/lists/${token}`;

/** Sent along with the link. */
export const publicWishlistShareText = (title: string) => `${title} : voici la liste de cadeaux`;
