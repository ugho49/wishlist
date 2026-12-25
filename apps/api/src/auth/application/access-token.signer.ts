import type { AccessTokenJwtPayload } from '@wishlist/common';

/** Makes the short-lived token that every request carries. */
export interface AccessTokenSigner {
  sign(payload: AccessTokenJwtPayload): Promise<string>;
}
