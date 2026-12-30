import type {
  AddEventAttendeeMutationVariables,
  AuthLoginWithGoogleMutation,
  CreateEventMutationVariables,
  CreateItemMutationVariables,
  CreatePublicWishlistMutationVariables,
  CreateSecretSantaMutationVariables,
  CreateStandaloneSecretSantaMutationVariables,
  ImportItemsMutationVariables,
  InviteSecretSantaParticipantsMutationVariables,
  RemindEventAttendeesMutationVariables,
  ScanItemUrlMutation,
  ScanItemUrlMutationVariables,
  SetItemsPurchasedMutationVariables,
  SetPublicItemReservationMutationVariables,
  SetSignupSourceMutationVariables,
  SetWishlistPublicMutationVariables,
  ToggleItemMutationVariables,
  TurnOffNotificationMutationVariables,
  UpdateNotificationPreferenceMutationVariables,
} from '../../gql';

import { isRejection, type SuccessOf } from '../../gql/rejection';

export type UsageProperties = Record<string, string | number | boolean | undefined>;
export type UsageEvent = { name: string; properties?: UsageProperties };

/** The domain of a shop, the only part of a link that is measured. */
export const shopOf = (url: string | null | undefined): string | undefined =>
  url && URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : undefined;

// biome-ignore lint/suspicious/noExplicitAny: each line below says the types of its own mutation
type ToUsageEvent = (variables: any, result: any) => UsageEvent;

/**
 * What is measured once a mutation worked, by the name of its document. Only counts, choices and yes or no: never a
 * title, a name, an email or a text that somebody typed.
 */
export const MUTATION_EVENTS: Record<string, ToUsageEvent> = {
  // Accounts
  AuthRegisterUser: () => ({ name: 'signed_up', properties: { method: 'email' } }),
  AuthLogin: () => ({ name: 'logged_in', properties: { method: 'email' } }),
  AuthLoginWithGoogle: (_, { newUserCreated }: SuccessOf<AuthLoginWithGoogleMutation['loginWithGoogle']>) => ({
    name: newUserCreated ? 'signed_up' : 'logged_in',
    properties: { method: 'google' },
  }),
  VerifyEmail: () => ({ name: 'email_verified' }),
  SetSignupSource: ({ input }: SetSignupSourceMutationVariables) => ({
    name: 'signup_source_given',
    properties: { source: input.source },
  }),
  DeleteAccount: () => ({ name: 'account_deleted' }),

  // Events
  CreateEvent: ({ input }: CreateEventMutationVariables) => ({
    name: 'event_created',
    properties: { invited_count: input.attendees?.length ?? 0 },
  }),
  DeleteEvent: () => ({ name: 'event_deleted' }),
  AddEventAttendee: ({ input }: AddEventAttendeeMutationVariables) => ({
    name: 'attendee_invited',
    properties: { has_account: Boolean(input.userId) },
  }),
  RemindEventAttendees: ({ attendeeIds }: RemindEventAttendeesMutationVariables) => ({
    name: 'attendees_reminded',
    properties: { count: attendeeIds.length },
  }),

  // Wishlists. The one made in several steps goes through REST: `CreateWishlistPage` measures it
  CreatePublicWishlist: ({ input }: CreatePublicWishlistMutationVariables) => ({
    name: 'wishlist_created',
    properties: { is_public: true, mode: input.mode, occasion: input.occasion },
  }),
  DeleteWishlist: () => ({ name: 'wishlist_deleted' }),
  SetWishlistPublic: ({ isPublic }: SetWishlistPublicMutationVariables) => ({
    name: isPublic ? 'public_link_opened' : 'public_link_closed',
  }),
  LinkWishlistToEvent: () => ({ name: 'wishlist_linked_to_event' }),
  AddWishlistCoOwner: () => ({ name: 'co_owner_added' }),

  // Items
  CreateItem: ({ input }: CreateItemMutationVariables) => ({
    name: 'item_added',
    properties: {
      shop: shopOf(input.url),
      has_link: Boolean(input.url),
      has_picture: Boolean(input.pictureUrl),
      has_details: Boolean(input.description),
      has_score: Boolean(input.score),
    },
  }),
  ScanItemUrl: (
    { input }: ScanItemUrlMutationVariables,
    { pictureUrl }: SuccessOf<ScanItemUrlMutation['scanItemUrl']>,
  ) => ({
    name: 'item_link_scanned',
    properties: { shop: shopOf(input.url), picture_found: Boolean(pictureUrl) },
  }),
  ImportItems: ({ input }: ImportItemsMutationVariables) => ({
    name: 'items_imported',
    properties: { count: input.sourceItemIds.length },
  }),
  DeleteItem: () => ({ name: 'item_deleted' }),
  ToggleItem: ({ reserved }: ToggleItemMutationVariables) => ({
    name: reserved ? 'item_reserved' : 'item_released',
    properties: { from: 'event' },
  }),
  SetPublicItemReservation: ({ reserved }: SetPublicItemReservationMutationVariables) => ({
    name: reserved ? 'item_reserved' : 'item_released',
    properties: { from: 'public_link' },
  }),
  SetItemsPurchased: ({ input }: SetItemsPurchasedMutationVariables) => ({
    name: input.purchased ? 'items_purchased' : 'items_not_purchased',
    properties: { count: input.itemIds.length },
  }),

  // Secret Santa
  CreateSecretSanta: ({ input }: CreateSecretSantaMutationVariables) => ({
    name: 'secret_santa_created',
    properties: { standalone: false, has_budget: Boolean(input.budget) },
  }),
  CreateStandaloneSecretSanta: ({ input }: CreateStandaloneSecretSantaMutationVariables) => ({
    name: 'secret_santa_created',
    properties: {
      standalone: true,
      has_budget: Boolean(input.budget),
      invited_count: input.participants.length,
    },
  }),
  InviteSecretSantaParticipants: ({ participants }: InviteSecretSantaParticipantsMutationVariables) => ({
    name: 'secret_santa_invited',
    properties: { count: [participants].flat().length },
  }),
  JoinSecretSanta: () => ({ name: 'secret_santa_joined' }),
  StartSecretSanta: () => ({ name: 'secret_santa_drawn' }),
  CancelSecretSanta: () => ({ name: 'secret_santa_cancelled' }),
  RevealMySecretSantaDraw: () => ({ name: 'secret_santa_revealed' }),

  // Notifications
  UpdateNotificationPreference: ({ input }: UpdateNotificationPreferenceMutationVariables) => ({
    name: 'notification_channel_chosen',
    properties: { type: input.type, channel: input.channel },
  }),
  TurnOffNotification: ({ input }: TurnOffNotificationMutationVariables) => ({
    name: 'notification_turned_off',
    properties: { type: input.type },
  }),
};

type Result = { __typename: string; code?: string };

/** What the admins do in the admin is not a use of the app. */
const isMeasured = (mutation: string) => !mutation.startsWith('Admin');

/** An action that the API refused, or that failed: where people get stuck. */
export const refusedEvent = (mutation: string, reason: string): UsageEvent | undefined =>
  isMeasured(mutation) ? { name: 'action_refused', properties: { action: mutation, reason } } : undefined;

export function mutationEvent(mutation: string, variables: unknown, data: unknown): UsageEvent | undefined {
  // A mutation document has a single field. Those of REST have no result union
  const [result] = Object.values(data ?? {}) as (Result | undefined)[];
  if (!result?.__typename) return undefined;

  const { __typename: type, code } = result;
  if (isRejection(result)) return refusedEvent(mutation, code ?? type);
  return MUTATION_EVENTS[mutation]?.(variables, result);
}
