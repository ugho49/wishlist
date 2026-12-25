import { type UserId, uuid, type WishlistId } from '@wishlist/common';

export abstract class BucketService {
  abstract removeIfExist(param: { destination: string }): Promise<void>;
  abstract upload(param: { destination: string; data: Buffer; contentType: string }): Promise<string>;
  abstract uploadFile(param: { destination: string; file: File }): Promise<string>;

  public getLogoDestination(wishlistId: WishlistId) {
    return `pictures/wishlists/${wishlistId}/logo`;
  }

  /** A new address each time: a browser would keep showing the former picture under the same one. */
  public newUserPictureDestination(userId: UserId) {
    return `pictures/users/${userId}/${uuid()}`;
  }

  /** Every place where a user may have a picture. The first one is where they went in the past. */
  public getUserPictureFolders(userId: UserId) {
    return [`pictures/${userId}/`, `pictures/users/${userId}/`];
  }

  public async removeUserPictures(userId: UserId): Promise<void> {
    await Promise.all(this.getUserPictureFolders(userId).map(destination => this.removeIfExist({ destination })));
  }
}
