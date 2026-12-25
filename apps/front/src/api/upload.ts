/**
 * Minimal REST helpers for the multipart/form-data endpoints that intentionally
 * stay on REST (GraphQL handles JSON only here). Everything else goes through
 * the generated GraphQL hooks.
 *
 * Auth + base URL mirror the GraphQL fetcher (`../gql/fetcher`): the access
 * token is read from localStorage and the base URL from the environment.
 */
import type {
  CreateWishlistHttpResponse,
  UpdateUserPictureHttpResponse,
  UploadWishlistLogoHttpResponse,
  UserId,
  WishlistId,
} from '@wishlist/common';

import { PICTURE_REFUSALS } from '@wishlist/common';

import { getValidAccessToken } from '../core/services/session-refresh';
import { environment } from '../environment';
import { UserFacingError } from '../utils/user-facing-error';

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getValidAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** A refused picture says why, in words for the user. The other messages of the API are technical. */
async function toUploadError(path: string, response: Response): Promise<Error> {
  const body = (await response.json().catch(() => undefined)) as { message?: unknown } | undefined;
  const refusal = Object.values(PICTURE_REFUSALS).find(message => message === body?.message);

  return refusal ? new UserFacingError(refusal) : new Error(`Request to ${path} failed with status ${response.status}`);
}

async function postForm<T>(path: string, form: FormData, method: 'POST' | 'PUT' = 'POST'): Promise<T> {
  // NB: do not set Content-Type manually — the browser adds the multipart boundary.
  const response = await fetch(`${environment.apiBaseUrl}${path}`, {
    method,
    headers: await authHeaders(),
    body: form,
  });

  if (!response.ok) {
    throw await toUploadError(path, response);
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export function uploadUserPicture(file: File): Promise<UpdateUserPictureHttpResponse> {
  const form = new FormData();
  form.append('file', file);
  return postForm('/user/upload-picture', form);
}

export function uploadAdminUserPicture(userId: UserId, file: File): Promise<UpdateUserPictureHttpResponse> {
  const form = new FormData();
  form.append('file', file);
  return postForm(`/admin/user/${userId}/upload-picture`, form);
}

export function uploadWishlistLogo(wishlistId: WishlistId, file: File): Promise<UploadWishlistLogoHttpResponse> {
  const form = new FormData();
  form.append('file', file);
  return postForm(`/wishlist/${wishlistId}/upload-logo`, form);
}

/**
 * Wishlist creation stays on REST because it accepts an optional image upload.
 * `data` is the JSON payload (serialized into the `data` field) and `image` is
 * the optional logo file. Returns the created wishlist id.
 */
export function createWishlistMultipart(data: unknown, image?: File): Promise<CreateWishlistHttpResponse> {
  const form = new FormData();
  form.append('data', JSON.stringify(data));
  if (image) {
    form.append('image', image);
  }
  return postForm('/wishlist', form);
}
