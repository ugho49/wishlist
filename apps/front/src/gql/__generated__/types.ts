import type { Ids } from '@wishlist/common'
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  AttendeeId: { input: Ids["AttendeeId"]; output: Ids["AttendeeId"]; }
  EventId: { input: Ids["EventId"]; output: Ids["EventId"]; }
  ItemId: { input: Ids["ItemId"]; output: Ids["ItemId"]; }
  PushSubscriptionId: { input: Ids["PushSubscriptionId"]; output: Ids["PushSubscriptionId"]; }
  SecretSantaId: { input: Ids["SecretSantaId"]; output: Ids["SecretSantaId"]; }
  SecretSantaUserId: { input: Ids["SecretSantaUserId"]; output: Ids["SecretSantaUserId"]; }
  UserAccountId: { input: Ids["UserAccountId"]; output: Ids["UserAccountId"]; }
  UserId: { input: Ids["UserId"]; output: Ids["UserId"]; }
  UserSessionId: { input: Ids["UserSessionId"]; output: Ids["UserSessionId"]; }
  WishlistId: { input: Ids["WishlistId"]; output: Ids["WishlistId"]; }
};

/** Either an email, or the id of someone the current user already attends an event with. */
export type AddEventAttendeeInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<AttendeeRole>;
  userId?: InputMaybe<Scalars['UserId']['input']>;
};

export type AddEventAttendeeResult = BusinessRuleRejection | EventAttendee | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export type AddSecretSantaUsersInput = {
  attendeeIds: Array<Scalars['AttendeeId']['input']>;
};

export type AddSecretSantaUsersOutput = {
  __typename?: 'AddSecretSantaUsersOutput';
  users: Array<SecretSantaUser>;
};

export type AddSecretSantaUsersResult = AddSecretSantaUsersOutput | BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export type AddWishlistCoOwnerInput = {
  userId: Scalars['UserId']['input'];
};

export type AddWishlistCoOwnerResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminDeleteEventAttendeeResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminDeleteEventResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminDeleteUserResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminDeleteWishlistResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminEventPaginationFilters = {
  criteria?: InputMaybe<Scalars['String']['input']>;
  /** Only the events when left out. */
  kind?: InputMaybe<EventKind>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  userId?: InputMaybe<Scalars['UserId']['input']>;
};

export type AdminEventsStats = {
  __typename?: 'AdminEventsStats';
  createdByMonth: Array<AdminMonthlyCount>;
  pastCount: Scalars['Int']['output'];
  totalCount: Scalars['Int']['output'];
  upcomingCount: Scalars['Int']['output'];
};

export type AdminEventsStatsResult = AdminEventsStats | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection;

export type AdminGetAllUsers = {
  __typename?: 'AdminGetAllUsers';
  data: Array<UserFull>;
  pagination: Pagination;
};

export type AdminGetAllUsersPaginationFilters = {
  criteria?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type AdminGetAllUsersResult = AdminGetAllUsers | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type AdminGetEventByIdResult = Event | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export type AdminGetEventsResult = ForbiddenRejection | GetEventsPagedResponse | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type AdminGetUserByIdResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | UserFull | ValidationRejection;

export type AdminGetWishlistByIdResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | Wishlist;

export type AdminGetWishlists = {
  __typename?: 'AdminGetWishlists';
  data: Array<Wishlist>;
  pagination: Pagination;
};

export type AdminGetWishlistsResult = AdminGetWishlists | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type AdminMergeUsersInput = {
  accountIds: Array<Scalars['UserAccountId']['input']>;
  eventIds: Array<Scalars['EventId']['input']>;
  profile: AdminMergeUsersProfileInput;
  sourceUserId: Scalars['UserId']['input'];
  targetUserId: Scalars['UserId']['input'];
  transferReservations: Scalars['Boolean']['input'];
  wishlistIds: Array<Scalars['WishlistId']['input']>;
};

export type AdminMergeUsersProfileInput = {
  birthday: AdminUserMergeSide;
  email: AdminUserMergeSide;
  firstName: AdminUserMergeSide;
  lastName: AdminUserMergeSide;
  picture: AdminUserMergeSide;
};

export type AdminMergeUsersResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminMonthlyCount = {
  __typename?: 'AdminMonthlyCount';
  count: Scalars['Int']['output'];
  month: Scalars['String']['output'];
};

/** The email that tells what is new in the app: the admins start it, then the server sends one batch a day */
export type AdminNews = {
  __typename?: 'AdminNews';
  /** How many accounts a batch goes to */
  dailyLimit: Scalars['Int']['output'];
  /** When the next batch leaves, provided that the sending is on by then */
  nextBatchAt: Scalars['String']['output'];
  receivedCount: Scalars['Int']['output'];
  /** The accounts that knew the app before its news, have a proven address and want the news */
  remainingCount: Scalars['Int']['output'];
  /** Null until an admin starts the sending, once it is stopped, and once everybody received the email */
  startedAt?: Maybe<Scalars['String']['output']>;
  subject: Scalars['String']['output'];
};

export type AdminNewsResult = AdminNews | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection;

export type AdminQueues = {
  __typename?: 'AdminQueues';
  /** The page that shows the background jobs, on the private network. Null when it is not set. */
  dashboardUrl?: Maybe<Scalars['String']['output']>;
  /** The emails that never left, over the last 7 days. */
  lostMailsCount: Scalars['Int']['output'];
  /** The emails refused so far that will be tried again, at the latest within a week. */
  waitingMailsCount: Scalars['Int']['output'];
};

export type AdminQueuesResult = AdminQueues | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection;

export type AdminRemoveUserPictureResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminRemoveWishlistCoOwnerResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminRemoveWishlistLogoResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminRevokeAllUserSessionsResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminRevokeUserSessionResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminSendTestNewsResult = ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | VoidOutput;

export type AdminSetNewsSendingResult = AdminNews | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection;

export type AdminSetUserAdminResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminUpdateEventAttendeeRoleResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminUpdateEventResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminUpdateUserProfileInput = {
  birthday?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  firstname?: InputMaybe<Scalars['String']['input']>;
  isEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  lastname?: InputMaybe<Scalars['String']['input']>;
  newPassword?: InputMaybe<Scalars['String']['input']>;
};

export type AdminUpdateUserProfileResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

/**
 * The managers and the mode of a list, set together since they constrain each other: only a list in shared mode can
 * have a co-owner, and the co-owner cannot be the owner.
 */
export type AdminUpdateWishlistManagementInput = {
  /** Null removes the co-owner */
  coOwnerId?: InputMaybe<Scalars['UserId']['input']>;
  mode: WishlistMode;
  ownerId: Scalars['UserId']['input'];
};

export type AdminUpdateWishlistManagementResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminUpdateWishlistResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type AdminUserMergeCandidate = {
  __typename?: 'AdminUserMergeCandidate';
  events: Array<AdminUserMergeEvent>;
  reservedItemCount: Scalars['Int']['output'];
  user: UserFull;
  wishlists: Array<AdminUserMergeWishlist>;
};

export type AdminUserMergeEvent = {
  __typename?: 'AdminUserMergeEvent';
  eventDate: Scalars['String']['output'];
  icon?: Maybe<Scalars['String']['output']>;
  id: Scalars['EventId']['output'];
  inSecretSanta: Scalars['Boolean']['output'];
  role: AttendeeRole;
  title: Scalars['String']['output'];
};

export type AdminUserMergePreview = {
  __typename?: 'AdminUserMergePreview';
  source: AdminUserMergeCandidate;
  target: AdminUserMergeCandidate;
};

export type AdminUserMergePreviewResult = AdminUserMergePreview | BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export enum AdminUserMergeSide {
  Source = 'SOURCE',
  Target = 'TARGET'
}

export type AdminUserMergeWishlist = {
  __typename?: 'AdminUserMergeWishlist';
  eventIds: Array<Scalars['EventId']['output']>;
  id: Scalars['WishlistId']['output'];
  isCoOwner: Scalars['Boolean']['output'];
  itemCount: Scalars['Int']['output'];
  logoUrl?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
};

export type AdminUsersStats = {
  __typename?: 'AdminUsersStats';
  adminCount: Scalars['Int']['output'];
  createdByMonth: Array<AdminMonthlyCount>;
  enabledCount: Scalars['Int']['output'];
  totalCount: Scalars['Int']['output'];
};

export type AdminUsersStatsResult = AdminUsersStats | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection;

export type AdminWishlistPaginationFilters = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  userId: Scalars['UserId']['input'];
};

export enum AttendeeRole {
  Admin = 'ADMIN',
  Creator = 'CREATOR',
  Participant = 'PARTICIPANT'
}

export enum BusinessRuleCode {
  AlreadyInSecretSanta = 'ALREADY_IN_SECRET_SANTA',
  AttendeeAlreadyInvited = 'ATTENDEE_ALREADY_INVITED',
  EmailAlreadyTaken = 'EMAIL_ALREADY_TAKEN',
  EmailChangeAlreadyPending = 'EMAIL_CHANGE_ALREADY_PENDING',
  EmailNotVerified = 'EMAIL_NOT_VERIFIED',
  EmailUnchanged = 'EMAIL_UNCHANGED',
  EventFinished = 'EVENT_FINISHED',
  EventHasStartedSecretSanta = 'EVENT_HAS_STARTED_SECRET_SANTA',
  EventHasWishlists = 'EVENT_HAS_WISHLISTS',
  GoogleAccountAlreadyLinked = 'GOOGLE_ACCOUNT_ALREADY_LINKED',
  GoogleAccountUnknown = 'GOOGLE_ACCOUNT_UNKNOWN',
  GoogleEmailNotVerified = 'GOOGLE_EMAIL_NOT_VERIFIED',
  GoogleProfileIncomplete = 'GOOGLE_PROFILE_INCOMPLETE',
  IdentityNotConfirmed = 'IDENTITY_NOT_CONFIRMED',
  InvalidSecretSantaExclusion = 'INVALID_SECRET_SANTA_EXCLUSION',
  InvalidUserMerge = 'INVALID_USER_MERGE',
  InvalidVerificationCode = 'INVALID_VERIFICATION_CODE',
  InvalidVerificationLink = 'INVALID_VERIFICATION_LINK',
  InvalidWishlistManagement = 'INVALID_WISHLIST_MANAGEMENT',
  ItemAlreadyReserved = 'ITEM_ALREADY_RESERVED',
  NotificationCannotBeDisabled = 'NOTIFICATION_CANNOT_BE_DISABLED',
  OnlyWayToSignIn = 'ONLY_WAY_TO_SIGN_IN',
  PasswordCannotBeUnlinked = 'PASSWORD_CANNOT_BE_UNLINKED',
  PushNotConfigured = 'PUSH_NOT_CONFIGURED',
  RateLimited = 'RATE_LIMITED',
  SecretSantaAlreadyExists = 'SECRET_SANTA_ALREADY_EXISTS',
  SecretSantaAlreadyStarted = 'SECRET_SANTA_ALREADY_STARTED',
  SecretSantaDrawImpossible = 'SECRET_SANTA_DRAW_IMPOSSIBLE',
  SurpriseListRequired = 'SURPRISE_LIST_REQUIRED',
  TooManyEvents = 'TOO_MANY_EVENTS',
  TooManyReservations = 'TOO_MANY_RESERVATIONS',
  UserInStartedSecretSanta = 'USER_IN_STARTED_SECRET_SANTA',
  WrongOldPassword = 'WRONG_OLD_PASSWORD'
}

export type BusinessRuleRejection = {
  __typename?: 'BusinessRuleRejection';
  code: BusinessRuleCode;
  message: Scalars['String']['output'];
};

export type CancelEmailChangeResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | VoidOutput;

export type CancelSecretSantaResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | VoidOutput;

export type ChangeUserPasswordInput = {
  newPassword: Scalars['String']['input'];
  oldPassword: Scalars['String']['input'];
};

export type ChangeUserPasswordResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type ClosestFriendsOutput = {
  __typename?: 'ClosestFriendsOutput';
  users: Array<User>;
};

export type ClosestFriendsResult = ClosestFriendsOutput | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type ConfirmEmailChangeInput = {
  newEmail: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type ConfirmEmailChangeResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

/** Either an email, or the id of someone the current user already attends an event with. */
export type CreateEventAttendeeInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  role?: InputMaybe<AttendeeRole>;
  userId?: InputMaybe<Scalars['UserId']['input']>;
};

export type CreateEventInput = {
  attendees?: InputMaybe<Array<CreateEventAttendeeInput>>;
  description?: InputMaybe<Scalars['String']['input']>;
  eventDate: Scalars['String']['input'];
  icon?: InputMaybe<Scalars['String']['input']>;
  title: Scalars['String']['input'];
};

export type CreateEventResult = BusinessRuleRejection | Event | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export type CreateItemInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  pictureUrl?: InputMaybe<Scalars['String']['input']>;
  score?: InputMaybe<Scalars['Int']['input']>;
  url?: InputMaybe<Scalars['String']['input']>;
  wishlistId: Scalars['WishlistId']['input'];
};

export type CreateItemResult = ForbiddenRejection | InternalErrorRejection | Item | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

/** A list without an event, open to anyone holding its link. */
export type CreatePublicWishlistInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  mode: WishlistMode;
  occasion: WishlistOccasion;
  /** YYYY-MM-DD */
  occasionDate?: InputMaybe<Scalars['String']['input']>;
  title: Scalars['String']['input'];
};

export type CreatePublicWishlistResult = ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | Wishlist;

export type CreateSecretSantaInput = {
  budget?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  eventId: Scalars['EventId']['input'];
};

export type CreateSecretSantaResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | SecretSanta | UnauthorizedRejection | ValidationRejection;

/** A Secret Santa without an event: everything it needs in one go. */
export type CreateStandaloneSecretSantaInput = {
  budget?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  /** The day the gifts are exchanged (YYYY-MM-DD). */
  eventDate: Scalars['String']['input'];
  /** False when the organizer only runs the draw. Default true. */
  organizerParticipates?: InputMaybe<Scalars['Boolean']['input']>;
  /** May be empty: people can also join with the invitation link. */
  participants: Array<SecretSantaParticipantInput>;
  title: Scalars['String']['input'];
};

export type CreateStandaloneSecretSantaResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | SecretSanta | UnauthorizedRejection | ValidationRejection;

/** The logged-in user, with their private data. Only returned to that user. */
export type CurrentUser = {
  __typename?: 'CurrentUser';
  /** The accounts linked to sign in, like Google. The password is not one of them, see `hasPassword` */
  accounts?: Maybe<Array<UserAccount>>;
  birthday?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  email: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  hasPassword: Scalars['Boolean']['output'];
  id: Scalars['UserId']['output'];
  /** False until a new user proves that the address is theirs: the invitations sent to it wait for that */
  isEmailVerified: Scalars['Boolean']['output'];
  isEnabled: Scalars['Boolean']['output'];
  lastName: Scalars['String']['output'];
  pictureUrl?: Maybe<Scalars['String']['output']>;
  sessions?: Maybe<Array<UserSession>>;
  signupSource?: Maybe<SignupSource>;
  signupSourceDetail?: Maybe<Scalars['String']['output']>;
  updatedAt: Scalars['String']['output'];
};

/** Proves who is there, as in RequestEmailChangeInput */
export type DeleteAccountInput = {
  googleCode?: InputMaybe<Scalars['String']['input']>;
  password?: InputMaybe<Scalars['String']['input']>;
};

export type DeleteAccountResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type DeleteEventResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type DeleteItemResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type DeleteSecretSantaResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | VoidOutput;

export type DeleteSecretSantaUserResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | VoidOutput;

export type DeleteWishlistResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type EraseGuestResult = BusinessRuleRejection | InternalErrorRejection | NotFoundRejection | ValidationRejection | VoidOutput;

export type Event = {
  __typename?: 'Event';
  attendees: Array<EventAttendee>;
  /** Attendees who manage no list of this event with a wish of their own yet (pending invitees included). */
  attendeesWithoutWishlist: Array<EventAttendee>;
  createdAt: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  eventDate: Scalars['String']['output'];
  icon?: Maybe<Scalars['String']['output']>;
  id: Scalars['EventId']['output'];
  kind: EventKind;
  /** The role of the current user. Null for an admin of the site who does not attend the event. */
  myRole?: Maybe<AttendeeRole>;
  secretSanta?: Maybe<SecretSanta>;
  title: Scalars['String']['output'];
  updatedAt: Scalars['String']['output'];
  wishlistIds: Array<Scalars['WishlistId']['output']>;
  wishlists: Array<Wishlist>;
};

export type EventAttendee = {
  __typename?: 'EventAttendee';
  /** False while the last wishlist reminder is too recent to send another one, and after the only one of a guest without an account. */
  canBeReminded: Scalars['Boolean']['output'];
  id: Scalars['AttendeeId']['output'];
  /** When an admin of the event last reminded the attendee to fill their wishlist. */
  lastRemindedAt?: Maybe<Scalars['String']['output']>;
  /** The address of an invitee without an account yet. Null for someone who does not organize the event: see `status`. */
  pendingEmail?: Maybe<Scalars['String']['output']>;
  /** How the organizer named an invitee without an account yet. */
  pendingName?: Maybe<Scalars['String']['output']>;
  role: AttendeeRole;
  status: EventAttendeeStatus;
  user?: Maybe<User>;
};

export enum EventAttendeeStatus {
  /** Invited by email, without an account yet. */
  Invited = 'INVITED',
  /** With an account. */
  Joined = 'JOINED',
  /** Deleted their data after a draw they took part in: only seen among the participants of that Secret Santa. */
  Left = 'LEFT'
}

export enum EventKind {
  Event = 'EVENT',
  /** The container of a Secret Santa organized on its own: shown as a Secret Santa, never as an event. */
  SecretSanta = 'SECRET_SANTA'
}

export type EventPaginationFilters = {
  /** Only the events when left out. */
  kind?: InputMaybe<EventKind>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  onlyFuture?: InputMaybe<Scalars['Boolean']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type FieldError = {
  __typename?: 'FieldError';
  field: Scalars['String']['output'];
  message: Scalars['String']['output'];
};

export type ForbiddenRejection = {
  __typename?: 'ForbiddenRejection';
  message: Scalars['String']['output'];
};

export type GetCurrentUserResult = CurrentUser | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection;

export type GetEventByIdResult = Event | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection;

export type GetEventsPagedResponse = {
  __typename?: 'GetEventsPagedResponse';
  data: Array<Event>;
  pagination: Pagination;
};

export type GetGuestInvitationsResult = BusinessRuleRejection | GuestInvitations | InternalErrorRejection | NotFoundRejection | ValidationRejection;

export type GetImportableItemsOutput = {
  __typename?: 'GetImportableItemsOutput';
  items: Array<Item>;
};

export type GetImportableItemsResult = ForbiddenRejection | GetImportableItemsOutput | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection;

export type GetMyEventsResult = ForbiddenRejection | GetEventsPagedResponse | InternalErrorRejection | UnauthorizedRejection;

export type GetMyReservedItemsResult = ForbiddenRejection | GetReservedItemsPagedResponse | InternalErrorRejection | UnauthorizedRejection;

export type GetMySecretSantaDrawResult = ForbiddenRejection | InternalErrorRejection | MySecretSantaDraw | NotFoundRejection | UnauthorizedRejection;

export type GetMySecretSantasResult = ForbiddenRejection | GetSecretSantasPagedResponse | InternalErrorRejection | UnauthorizedRejection;

export type GetMyWishlistsResult = ForbiddenRejection | GetWishlistsPagedResponse | InternalErrorRejection | UnauthorizedRejection;

export type GetNotificationSettingsResult = ForbiddenRejection | InternalErrorRejection | NotificationSettings | UnauthorizedRejection;

export type GetPendingEmailChangeResult = ForbiddenRejection | InternalErrorRejection | PendingEmailChange | UnauthorizedRejection;

export type GetPublicWishlistResult = InternalErrorRejection | NotFoundRejection | PublicWishlist;

export type GetReservedItemsPagedResponse = {
  __typename?: 'GetReservedItemsPagedResponse';
  data: Array<ReservedItem>;
  pagination: Pagination;
  /** Gifts of the period the current user already bought, across every page. */
  purchasedCount: Scalars['Int']['output'];
};

export type GetSecretSantaForEventResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | SecretSanta | UnauthorizedRejection;

export type GetSecretSantaGuestDrawResult = InternalErrorRejection | NotFoundRejection | SecretSantaGuestDraw;

export type GetSecretSantaInvitationResult = InternalErrorRejection | NotFoundRejection | SecretSantaInvitation;

export type GetSecretSantasPagedResponse = {
  __typename?: 'GetSecretSantasPagedResponse';
  data: Array<SecretSanta>;
  pagination: Pagination;
};

export type GetWishlistByIdResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | Wishlist;

export type GetWishlistsPagedResponse = {
  __typename?: 'GetWishlistsPagedResponse';
  data: Array<Wishlist>;
  pagination: Pagination;
};

/** An event that an address without an account is invited to, as its owner sees it from the link of an email */
export type GuestInvitation = {
  __typename?: 'GuestInvitation';
  eventDate: Scalars['String']['output'];
  eventTitle: Scalars['String']['output'];
  /** Removing the address closes the only link to the draw they made. */
  hasRunningDraw: Scalars['Boolean']['output'];
};

export type GuestInvitations = {
  __typename?: 'GuestInvitations';
  invitations: Array<GuestInvitation>;
};

export type HealthResult = {
  __typename?: 'HealthResult';
  status: HealthStatus;
};

export enum HealthStatus {
  Degraded = 'DEGRADED',
  Error = 'ERROR',
  Ok = 'OK',
  ShuttingDown = 'SHUTTING_DOWN'
}

export type ImportItemsInput = {
  sourceItemIds: Array<Scalars['ItemId']['input']>;
  wishlistId: Scalars['WishlistId']['input'];
};

export type ImportItemsOutput = {
  __typename?: 'ImportItemsOutput';
  items: Array<Item>;
};

export type ImportItemsResult = ForbiddenRejection | ImportItemsOutput | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export type InternalErrorRejection = {
  __typename?: 'InternalErrorRejection';
  message: Scalars['String']['output'];
};

export type InviteSecretSantaParticipantsResult = AddSecretSantaUsersOutput | BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection;

export type Item = {
  __typename?: 'Item';
  createdAt: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ItemId']['output'];
  isSuggested?: Maybe<Scalars['Boolean']['output']>;
  name: Scalars['String']['output'];
  pictureUrl?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  takers: Array<ItemTaker>;
  url?: Maybe<Scalars['String']['output']>;
};

export type ItemPurchaseState = {
  __typename?: 'ItemPurchaseState';
  itemId: Scalars['ItemId']['output'];
  purchasedAt?: Maybe<Scalars['String']['output']>;
};

/**
 * A reservation of an item. Who reserved stays hidden (isAnonymous) from the other users when the reserver and the owner of
 * the list take part in the same started Secret Santa, on an event of the list: otherwise the reservations would hint at
 * who drew whom. What was reserved during a draw stays anonymous once it is cancelled. The reserver always sees their own
 * reservations.
 */
export type ItemTaker = {
  __typename?: 'ItemTaker';
  isAnonymous: Scalars['Boolean']['output'];
  takenAt: Scalars['String']['output'];
  /** Null when the reserver is anonymous. */
  user?: Maybe<User>;
  /** Null when the reserver is anonymous. */
  userId?: Maybe<Scalars['UserId']['output']>;
};

export type JoinSecretSantaOutput = {
  __typename?: 'JoinSecretSantaOutput';
  eventId: Scalars['EventId']['output'];
};

export type JoinSecretSantaResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | JoinSecretSantaOutput | NotFoundRejection | UnauthorizedRejection;

export type LinkUserToGoogleInput = {
  code: Scalars['String']['input'];
  /** Asked again to prove who is there: the Google account then opens this one */
  password: Scalars['String']['input'];
};

export type LinkUserToGoogleResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | UserAccount | ValidationRejection;

export type LinkWishlistToEventResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type LoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type LoginOutput = {
  __typename?: 'LoginOutput';
  accessToken: Scalars['String']['output'];
  refreshToken: Scalars['String']['output'];
};

export type LoginResult = BusinessRuleRejection | InternalErrorRejection | LoginOutput | UnauthorizedRejection | ValidationRejection;

export type LoginWithGoogleInput = {
  code: Scalars['String']['input'];
  createUserIfNotExists: Scalars['Boolean']['input'];
};

export type LoginWithGoogleOutput = {
  __typename?: 'LoginWithGoogleOutput';
  accessToken: Scalars['String']['output'];
  linkedToExistingUser?: Maybe<Scalars['Boolean']['output']>;
  newUserCreated?: Maybe<Scalars['Boolean']['output']>;
  refreshToken: Scalars['String']['output'];
};

export type LoginWithGoogleResult = BusinessRuleRejection | InternalErrorRejection | LoginWithGoogleOutput | UnauthorizedRejection | ValidationRejection;

export type LogoutInput = {
  refreshToken: Scalars['String']['input'];
};

export type LogoutResult = InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type Mutation = {
  __typename?: 'Mutation';
  addEventAttendee: AddEventAttendeeResult;
  addSecretSantaUsers: AddSecretSantaUsersResult;
  addWishlistCoOwner: AddWishlistCoOwnerResult;
  adminDeleteEvent: AdminDeleteEventResult;
  adminDeleteEventAttendee: AdminDeleteEventAttendeeResult;
  adminDeleteUser: AdminDeleteUserResult;
  adminDeleteWishlist: AdminDeleteWishlistResult;
  adminMergeUsers: AdminMergeUsersResult;
  adminRemoveUserPicture: AdminRemoveUserPictureResult;
  adminRemoveWishlistCoOwner: AdminRemoveWishlistCoOwnerResult;
  adminRemoveWishlistLogo: AdminRemoveWishlistLogoResult;
  adminRevokeAllUserSessions: AdminRevokeAllUserSessionsResult;
  adminRevokeUserSession: AdminRevokeUserSessionResult;
  /** Sends the email to the admin who asks, and to nobody else */
  adminSendTestNews: AdminSendTestNewsResult;
  /** Starts the sending, from the next batch on, or stops it */
  adminSetNewsSending: AdminSetNewsSendingResult;
  adminSetUserAdmin: AdminSetUserAdminResult;
  adminUpdateEvent: AdminUpdateEventResult;
  adminUpdateEventAttendeeRole: AdminUpdateEventAttendeeRoleResult;
  adminUpdateUserProfile: AdminUpdateUserProfileResult;
  adminUpdateWishlist: AdminUpdateWishlistResult;
  adminUpdateWishlistManagement: AdminUpdateWishlistManagementResult;
  /** Cancels the pending email change of the current user: its confirmation link stops working */
  cancelEmailChange: CancelEmailChangeResult;
  cancelSecretSanta: CancelSecretSantaResult;
  changeUserPassword: ChangeUserPasswordResult;
  confirmEmailChange: ConfirmEmailChangeResult;
  createEvent: CreateEventResult;
  createItem: CreateItemResult;
  createPublicWishlist: CreatePublicWishlistResult;
  createSecretSanta: CreateSecretSantaResult;
  createStandaloneSecretSanta: CreateStandaloneSecretSantaResult;
  /**
   * Final: deletes the current user, their lists and their files. The lists they share with a co-owner and the events
   * they organize go to someone else
   */
  deleteAccount: DeleteAccountResult;
  deleteEvent: DeleteEventResult;
  deleteItem: DeleteItemResult;
  deleteSecretSanta: DeleteSecretSantaResult;
  deleteSecretSantaUser: DeleteSecretSantaUserResult;
  deleteWishlist: DeleteWishlistResult;
  /** Public, like guestInvitations: removes the address from every event it was entered in. */
  eraseGuest: EraseGuestResult;
  importItems: ImportItemsResult;
  inviteSecretSantaParticipants: InviteSecretSantaParticipantsResult;
  joinSecretSanta: JoinSecretSantaResult;
  linkCurrentUserWithGoogle: LinkUserToGoogleResult;
  linkWishlistToEvent: LinkWishlistToEventResult;
  login: LoginResult;
  loginWithGoogle: LoginWithGoogleResult;
  logout: LogoutResult;
  /** The list of the current user in a standalone Secret Santa, created in surprise mode the first time. */
  openMySecretSantaWishlist: OpenMySecretSantaWishlistResult;
  refreshSession: RefreshSessionResult;
  /** From the link sent to the current address: forgets the change and closes every session */
  refuseEmailChange: RefuseEmailChangeResult;
  /**
   * Subscribes the current browser to push when the user turns it on; moves it to the current user when
   * another account subscribed it before. The device is read from the request's user agent
   */
  registerPushSubscription: RegisterPushSubscriptionResult;
  registerUser: RegisterUserResult;
  remindEventAttendees: RemindEventAttendeesResult;
  removeEventAttendee: RemoveEventAttendeeResult;
  /** Turns push off for one of the current user's devices, from any other one */
  removePushDevice: RemovePushDeviceResult;
  removeUserPicture: RemoveUserPictureResult;
  removeWishlistCoOwner: RemoveWishlistCoOwnerResult;
  removeWishlistLogo: RemoveWishlistLogoResult;
  /** Gives the list a new public link. The previous one stops working for good. */
  renewPublicWishlistLink: RenewPublicWishlistLinkResult;
  requestEmailChange: RequestEmailChangeResult;
  resetPassword: ResetPasswordResult;
  revealMySecretSantaDraw: RevealMySecretSantaDrawResult;
  revokeSession: RevokeSessionResult;
  scanItemUrl: ScanItemUrlResult;
  /** Sends a new code, the previous one stops working */
  sendEmailVerification: SendEmailVerificationResult;
  sendResetPasswordEmail: SendResetPasswordEmailResult;
  sendTestPushNotification: SendTestPushNotificationResult;
  /** Marks or unmarks as bought gifts the current user reserved. All or nothing: one unknown or unreserved gift rejects the whole call. */
  setItemsPurchased: SetItemsPurchasedResult;
  /** Reserves an item of a public list, or gives it back. Asking twice for the same thing changes nothing. */
  setPublicItemReservation: SetPublicItemReservationResult;
  /** Opens or closes the invitation link of a standalone Secret Santa. Reopening gives a new link. */
  setSecretSantaJoinLink: SetSecretSantaJoinLinkResult;
  setSignupSource: SetSignupSourceResult;
  /** Opens or closes the public link. Reopening gives the same link again. */
  setWishlistPublic: SetWishlistPublicResult;
  startSecretSanta: StartSecretSantaResult;
  /**
   * Sent on each visit while push is on: refreshes the keys and the device of a browser the current user
   * subscribed, never subscribes one. NotFoundRejection when the device was removed or dropped: the
   * browser unsubscribes then
   */
  syncPushSubscription: SyncPushSubscriptionResult;
  /** Reserves the item for the current user, or gives it back. Without `reserved`, reverses what is there: only for the pages opened before it existed. */
  toggleItem: ToggleItemResult;
  /** Public: turns off, by email and push, one of the notifications whose canBeDisabled is true */
  turnOffNotification: TurnOffNotificationResult;
  unlinkCurrentUserAccount: UnlinkCurrentUserAccountResult;
  unlinkWishlistFromEvent: UnlinkWishlistFromEventResult;
  /** Turns push off in the current browser */
  unregisterPushSubscription: UnregisterPushSubscriptionResult;
  updateEvent: UpdateEventResult;
  updateEventAttendeeRole: UpdateEventAttendeeRoleResult;
  updateItem: UpdateItemResult;
  updateNotificationPreference: UpdateNotificationPreferenceResult;
  updateSecretSanta: UpdateSecretSantaResult;
  updateSecretSantaUser: UpdateSecretSantaUserResult;
  updateUserPictureFromAccount: UpdateUserPictureFromAccountResult;
  updateUserProfile: UpdateUserProfileResult;
  updateWishlist: UpdateWishlistResult;
  /** With the code sent to the address of the current user */
  verifyEmail: VerifyEmailResult;
};


export type MutationAddEventAttendeeArgs = {
  eventId: Scalars['EventId']['input'];
  input: AddEventAttendeeInput;
};


export type MutationAddSecretSantaUsersArgs = {
  id: Scalars['SecretSantaId']['input'];
  input: AddSecretSantaUsersInput;
};


export type MutationAddWishlistCoOwnerArgs = {
  id: Scalars['WishlistId']['input'];
  input: AddWishlistCoOwnerInput;
};


export type MutationAdminDeleteEventArgs = {
  id: Scalars['EventId']['input'];
};


export type MutationAdminDeleteEventAttendeeArgs = {
  attendeeId: Scalars['AttendeeId']['input'];
  eventId: Scalars['EventId']['input'];
};


export type MutationAdminDeleteUserArgs = {
  userId: Scalars['UserId']['input'];
};


export type MutationAdminDeleteWishlistArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationAdminMergeUsersArgs = {
  input: AdminMergeUsersInput;
};


export type MutationAdminRemoveUserPictureArgs = {
  userId: Scalars['UserId']['input'];
};


export type MutationAdminRemoveWishlistCoOwnerArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationAdminRemoveWishlistLogoArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationAdminRevokeAllUserSessionsArgs = {
  userId: Scalars['UserId']['input'];
};


export type MutationAdminRevokeUserSessionArgs = {
  sessionId: Scalars['UserSessionId']['input'];
  userId: Scalars['UserId']['input'];
};


export type MutationAdminSetNewsSendingArgs = {
  active: Scalars['Boolean']['input'];
};


export type MutationAdminSetUserAdminArgs = {
  isAdmin: Scalars['Boolean']['input'];
  userId: Scalars['UserId']['input'];
};


export type MutationAdminUpdateEventArgs = {
  id: Scalars['EventId']['input'];
  input: UpdateEventInput;
};


export type MutationAdminUpdateEventAttendeeRoleArgs = {
  attendeeId: Scalars['AttendeeId']['input'];
  eventId: Scalars['EventId']['input'];
  role: AttendeeRole;
};


export type MutationAdminUpdateUserProfileArgs = {
  input: AdminUpdateUserProfileInput;
  userId: Scalars['UserId']['input'];
};


export type MutationAdminUpdateWishlistArgs = {
  id: Scalars['WishlistId']['input'];
  input: UpdateWishlistInput;
};


export type MutationAdminUpdateWishlistManagementArgs = {
  id: Scalars['WishlistId']['input'];
  input: AdminUpdateWishlistManagementInput;
};


export type MutationCancelSecretSantaArgs = {
  id: Scalars['SecretSantaId']['input'];
};


export type MutationChangeUserPasswordArgs = {
  input: ChangeUserPasswordInput;
};


export type MutationConfirmEmailChangeArgs = {
  input: ConfirmEmailChangeInput;
};


export type MutationCreateEventArgs = {
  input: CreateEventInput;
};


export type MutationCreateItemArgs = {
  input: CreateItemInput;
};


export type MutationCreatePublicWishlistArgs = {
  input: CreatePublicWishlistInput;
};


export type MutationCreateSecretSantaArgs = {
  input: CreateSecretSantaInput;
};


export type MutationCreateStandaloneSecretSantaArgs = {
  input: CreateStandaloneSecretSantaInput;
};


export type MutationDeleteAccountArgs = {
  input: DeleteAccountInput;
};


export type MutationDeleteEventArgs = {
  id: Scalars['EventId']['input'];
};


export type MutationDeleteItemArgs = {
  itemId: Scalars['ItemId']['input'];
};


export type MutationDeleteSecretSantaArgs = {
  id: Scalars['SecretSantaId']['input'];
};


export type MutationDeleteSecretSantaUserArgs = {
  id: Scalars['SecretSantaId']['input'];
  secretSantaUserId: Scalars['SecretSantaUserId']['input'];
};


export type MutationDeleteWishlistArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationEraseGuestArgs = {
  token: Scalars['String']['input'];
};


export type MutationImportItemsArgs = {
  input: ImportItemsInput;
};


export type MutationInviteSecretSantaParticipantsArgs = {
  id: Scalars['SecretSantaId']['input'];
  participants: Array<SecretSantaParticipantInput>;
};


export type MutationJoinSecretSantaArgs = {
  token: Scalars['String']['input'];
};


export type MutationLinkCurrentUserWithGoogleArgs = {
  input: LinkUserToGoogleInput;
};


export type MutationLinkWishlistToEventArgs = {
  eventId: Scalars['EventId']['input'];
  id: Scalars['WishlistId']['input'];
};


export type MutationLoginArgs = {
  input: LoginInput;
};


export type MutationLoginWithGoogleArgs = {
  input: LoginWithGoogleInput;
};


export type MutationLogoutArgs = {
  input: LogoutInput;
};


export type MutationOpenMySecretSantaWishlistArgs = {
  eventId: Scalars['EventId']['input'];
};


export type MutationRefreshSessionArgs = {
  input: RefreshSessionInput;
};


export type MutationRefuseEmailChangeArgs = {
  input: RefuseEmailChangeInput;
};


export type MutationRegisterPushSubscriptionArgs = {
  input: RegisterPushSubscriptionInput;
};


export type MutationRegisterUserArgs = {
  input: RegisterUserInput;
};


export type MutationRemindEventAttendeesArgs = {
  attendeeIds: Array<Scalars['AttendeeId']['input']>;
  eventId: Scalars['EventId']['input'];
};


export type MutationRemoveEventAttendeeArgs = {
  attendeeId: Scalars['AttendeeId']['input'];
  eventId: Scalars['EventId']['input'];
};


export type MutationRemovePushDeviceArgs = {
  input: RemovePushDeviceInput;
};


export type MutationRemoveWishlistCoOwnerArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationRemoveWishlistLogoArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationRenewPublicWishlistLinkArgs = {
  id: Scalars['WishlistId']['input'];
};


export type MutationRequestEmailChangeArgs = {
  input: RequestEmailChangeInput;
};


export type MutationResetPasswordArgs = {
  input: ResetPasswordInput;
};


export type MutationRevealMySecretSantaDrawArgs = {
  eventId: Scalars['EventId']['input'];
};


export type MutationRevokeSessionArgs = {
  input: RevokeSessionInput;
};


export type MutationScanItemUrlArgs = {
  input: ScanItemUrlInput;
};


export type MutationSendResetPasswordEmailArgs = {
  input: SendResetPasswordEmailInput;
};


export type MutationSendTestPushNotificationArgs = {
  input: SendTestPushNotificationInput;
};


export type MutationSetItemsPurchasedArgs = {
  input: SetItemsPurchasedInput;
};


export type MutationSetPublicItemReservationArgs = {
  itemId: Scalars['ItemId']['input'];
  reserved: Scalars['Boolean']['input'];
  token: Scalars['String']['input'];
};


export type MutationSetSecretSantaJoinLinkArgs = {
  id: Scalars['SecretSantaId']['input'];
  isOpen: Scalars['Boolean']['input'];
};


export type MutationSetSignupSourceArgs = {
  input: SetSignupSourceInput;
};


export type MutationSetWishlistPublicArgs = {
  id: Scalars['WishlistId']['input'];
  isPublic: Scalars['Boolean']['input'];
};


export type MutationStartSecretSantaArgs = {
  id: Scalars['SecretSantaId']['input'];
};


export type MutationSyncPushSubscriptionArgs = {
  input: SyncPushSubscriptionInput;
};


export type MutationToggleItemArgs = {
  itemId: Scalars['ItemId']['input'];
  reserved?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationTurnOffNotificationArgs = {
  input: TurnOffNotificationInput;
};


export type MutationUnlinkCurrentUserAccountArgs = {
  accountId: Scalars['UserAccountId']['input'];
};


export type MutationUnlinkWishlistFromEventArgs = {
  eventId: Scalars['EventId']['input'];
  id: Scalars['WishlistId']['input'];
};


export type MutationUnregisterPushSubscriptionArgs = {
  input: UnregisterPushSubscriptionInput;
};


export type MutationUpdateEventArgs = {
  id: Scalars['EventId']['input'];
  input: UpdateEventInput;
};


export type MutationUpdateEventAttendeeRoleArgs = {
  attendeeId: Scalars['AttendeeId']['input'];
  eventId: Scalars['EventId']['input'];
  role: AttendeeRole;
};


export type MutationUpdateItemArgs = {
  input: UpdateItemInput;
  itemId: Scalars['ItemId']['input'];
};


export type MutationUpdateNotificationPreferenceArgs = {
  input: UpdateNotificationPreferenceInput;
};


export type MutationUpdateSecretSantaArgs = {
  id: Scalars['SecretSantaId']['input'];
  input: UpdateSecretSantaInput;
};


export type MutationUpdateSecretSantaUserArgs = {
  id: Scalars['SecretSantaId']['input'];
  input: UpdateSecretSantaUserInput;
  secretSantaUserId: Scalars['SecretSantaUserId']['input'];
};


export type MutationUpdateUserPictureFromAccountArgs = {
  input: UpdateUserPictureFromAccountInput;
};


export type MutationUpdateUserProfileArgs = {
  input: UpdateUserProfileInput;
};


export type MutationUpdateWishlistArgs = {
  id: Scalars['WishlistId']['input'];
  input: UpdateWishlistInput;
};


export type MutationVerifyEmailArgs = {
  input: VerifyEmailInput;
};

export type MyReservedItemsFilters = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  period?: InputMaybe<ReservedItemPeriod>;
};

export type MySecretSantaDraw = {
  __typename?: 'MySecretSantaDraw';
  attendee: EventAttendee;
  revealed: Scalars['Boolean']['output'];
};

export type NotFoundRejection = {
  __typename?: 'NotFoundRejection';
  message: Scalars['String']['output'];
};

export enum NotificationChannel {
  Email = 'EMAIL',
  EmailAndPush = 'EMAIL_AND_PUSH',
  /** Turned off, only for the notifications whose canBeDisabled is true */
  None = 'NONE',
  /** Push only: without any subscribed device, the email is sent instead */
  Push = 'PUSH'
}

export type NotificationPreference = {
  __typename?: 'NotificationPreference';
  canBeDisabled: Scalars['Boolean']['output'];
  channel: NotificationChannel;
  type: NotificationType;
};

export type NotificationSettings = {
  __typename?: 'NotificationSettings';
  /** Every notification type with its channel, in display order */
  preferences: Array<NotificationPreference>;
  /** The current user's browsers subscribed to push, oldest first */
  pushDevices: Array<PushDevice>;
  /** VAPID public key (the browser's applicationServerKey); null when push is not configured */
  pushPublicKey?: Maybe<Scalars['String']['output']>;
};

/**
 * The notifications a user can receive by email and/or push. Account emails (welcome, password,
 * email change) always go by email.
 */
export enum NotificationType {
  /** Added as co-owner of a wishlist */
  AddedAsCoOwner = 'ADDED_AS_CO_OWNER',
  /** Added to an event */
  AddedToEvent = 'ADDED_TO_EVENT',
  /** 30 days before the user's birthday */
  BirthdayReminder = 'BIRTHDAY_REMINDER',
  /** What is new in the app, from time to time */
  News = 'NEWS',
  /** Daily digest of the items the other attendees added */
  NewItems = 'NEW_ITEMS',
  /** Secret Santa draw and cancellation */
  SecretSanta = 'SECRET_SANTA',
  /** An admin of an event asked to fill the wishlist */
  WishlistReminder = 'WISHLIST_REMINDER'
}

export type OpenMySecretSantaWishlistResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | Wishlist;

export type Pagination = {
  __typename?: 'Pagination';
  pageNumber: Scalars['Int']['output'];
  pageSize: Scalars['Int']['output'];
  totalElements: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type PaginationFilters = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type PendingEmailChange = {
  __typename?: 'PendingEmailChange';
  expiredAt: Scalars['String']['output'];
  newEmail: Scalars['String']['output'];
};

/** What the public link shows to anyone holding it, signed in or not. */
export type PublicWishlist = {
  __typename?: 'PublicWishlist';
  description?: Maybe<Scalars['String']['output']>;
  items: Array<PublicWishlistItem>;
  logoUrl?: Maybe<Scalars['String']['output']>;
  /** Set for the managers only: the list they edit. */
  managedWishlistId?: Maybe<Scalars['WishlistId']['output']>;
  /** In shared mode, the managers see who reserves what: the guests must know it. */
  mode: WishlistMode;
  occasion?: Maybe<WishlistOccasion>;
  occasionDate?: Maybe<Scalars['String']['output']>;
  /** First names of the managers. */
  ownerNames: Array<Scalars['String']['output']>;
  /** On a list in surprise mode: true for its managers, and for a visitor who is not signed in (they may be one). */
  reservationsHidden: Scalars['Boolean']['output'];
  title: Scalars['String']['output'];
};

/** An item of a public list. It never says who reserved it. */
export type PublicWishlistItem = {
  __typename?: 'PublicWishlistItem';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ItemId']['output'];
  /** Always false when PublicWishlist.reservationsHidden is true. */
  isReserved: Scalars['Boolean']['output'];
  isReservedByMe: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  pictureUrl?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  url?: Maybe<Scalars['String']['output']>;
};

/**
 * A browser subscribed to the push notifications of a user, as the user and the admins see it: the
 * endpoint and the keys stay on the server
 */
export type PushDevice = {
  __typename?: 'PushDevice';
  /** When push was turned on in this browser */
  createdAt: Scalars['String']['output'];
  /** Read from the user agent of the browser, like the device of a session */
  device: UserSessionDevice;
  id: Scalars['PushSubscriptionId']['output'];
  service: PushService;
  /** Last visit of the app in this browser: it syncs the subscription once per visit while push is on */
  updatedAt: Scalars['String']['output'];
};

/** The push service a browser subscribed through, read from its endpoint: it tells the browser family */
export enum PushService {
  /** Safari on Mac, and the app added to the home screen on iPhone and iPad */
  Apple = 'APPLE',
  /** Chrome, Android and the other Chromium browsers */
  Google = 'GOOGLE',
  /** Edge on Windows */
  Microsoft = 'MICROSOFT',
  /** Firefox */
  Mozilla = 'MOZILLA',
  Other = 'OTHER'
}

export type Query = {
  __typename?: 'Query';
  adminEvent: AdminGetEventByIdResult;
  adminEvents: AdminGetEventsResult;
  adminEventsStats: AdminEventsStatsResult;
  adminNews: AdminNewsResult;
  adminQueues: AdminQueuesResult;
  adminUser: AdminGetUserByIdResult;
  adminUserMergePreview: AdminUserMergePreviewResult;
  adminUsers: AdminGetAllUsersResult;
  adminUsersStats: AdminUsersStatsResult;
  adminWishlist: AdminGetWishlistByIdResult;
  adminWishlists: AdminGetWishlistsResult;
  closestFriends: ClosestFriendsResult;
  currentUser: GetCurrentUserResult;
  event?: Maybe<GetEventByIdResult>;
  events: GetMyEventsResult;
  /** Public: the token comes from an email sent to someone without an account. */
  guestInvitations: GetGuestInvitationsResult;
  health: HealthResult;
  importableItems: GetImportableItemsResult;
  myReservedItems: GetMyReservedItemsResult;
  mySecretSantaDraw?: Maybe<GetMySecretSantaDrawResult>;
  mySecretSantas: GetMySecretSantasResult;
  notificationSettings: GetNotificationSettingsResult;
  pendingEmailChange?: Maybe<GetPendingEmailChangeResult>;
  /** Public: the token is the secret of the link. */
  publicWishlist: GetPublicWishlistResult;
  /** Users of the current user's circle (who attend an event with them) matching the keyword */
  searchUsers: SearchUsersResult;
  secretSanta?: Maybe<GetSecretSantaForEventResult>;
  /** Public: the token is the secret of the participant's personal link. */
  secretSantaGuestDraw: GetSecretSantaGuestDrawResult;
  /** Public: the token is the secret of the invitation link. */
  secretSantaInvitation: GetSecretSantaInvitationResult;
  /** The account owning that exact email, rate limited (RATE_LIMITED business rule) */
  userByEmail: UserByEmailResult;
  wishlist?: Maybe<GetWishlistByIdResult>;
  wishlists: GetMyWishlistsResult;
};


export type QueryAdminEventArgs = {
  id: Scalars['EventId']['input'];
};


export type QueryAdminEventsArgs = {
  filters: AdminEventPaginationFilters;
};


export type QueryAdminUserArgs = {
  userId: Scalars['UserId']['input'];
};


export type QueryAdminUserMergePreviewArgs = {
  sourceUserId: Scalars['UserId']['input'];
  targetUserId: Scalars['UserId']['input'];
};


export type QueryAdminUsersArgs = {
  input?: InputMaybe<AdminGetAllUsersPaginationFilters>;
};


export type QueryAdminWishlistArgs = {
  id: Scalars['WishlistId']['input'];
};


export type QueryAdminWishlistsArgs = {
  filters: AdminWishlistPaginationFilters;
};


export type QueryClosestFriendsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryEventArgs = {
  id: Scalars['EventId']['input'];
};


export type QueryEventsArgs = {
  filters: EventPaginationFilters;
};


export type QueryGuestInvitationsArgs = {
  token: Scalars['String']['input'];
};


export type QueryImportableItemsArgs = {
  wishlistId: Scalars['WishlistId']['input'];
};


export type QueryMyReservedItemsArgs = {
  filters: MyReservedItemsFilters;
};


export type QueryMySecretSantaDrawArgs = {
  eventId: Scalars['EventId']['input'];
};


export type QueryMySecretSantasArgs = {
  filters: PaginationFilters;
};


export type QueryPublicWishlistArgs = {
  token: Scalars['String']['input'];
};


export type QuerySearchUsersArgs = {
  keyword: Scalars['String']['input'];
};


export type QuerySecretSantaArgs = {
  eventId: Scalars['EventId']['input'];
};


export type QuerySecretSantaGuestDrawArgs = {
  token: Scalars['String']['input'];
};


export type QuerySecretSantaInvitationArgs = {
  token: Scalars['String']['input'];
};


export type QueryUserByEmailArgs = {
  email: Scalars['String']['input'];
};


export type QueryWishlistArgs = {
  id: Scalars['WishlistId']['input'];
};


export type QueryWishlistsArgs = {
  filters: PaginationFilters;
};

export type RefreshSessionInput = {
  refreshToken: Scalars['String']['input'];
};

export type RefreshSessionResult = BusinessRuleRejection | InternalErrorRejection | LoginOutput | UnauthorizedRejection | ValidationRejection;

export type RefuseEmailChangeInput = {
  token: Scalars['String']['input'];
};

export type RefuseEmailChangeResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

/** The subscription returned by PushManager.subscribe() in the browser */
export type RegisterPushSubscriptionInput = {
  auth: Scalars['String']['input'];
  endpoint: Scalars['String']['input'];
  p256dh: Scalars['String']['input'];
};

export type RegisterPushSubscriptionResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | PushDevice | UnauthorizedRejection | ValidationRejection;

export type RegisterUserInput = {
  birthday?: InputMaybe<Scalars['String']['input']>;
  email: Scalars['String']['input'];
  firstname: Scalars['String']['input'];
  lastname: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type RegisterUserResult = BusinessRuleRejection | CurrentUser | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type RemindEventAttendeesOutput = {
  __typename?: 'RemindEventAttendeesOutput';
  /** Attendees actually emailed: the ones who filled their list or were reminded too recently are skipped. */
  remindedCount: Scalars['Int']['output'];
};

export type RemindEventAttendeesResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | RemindEventAttendeesOutput | UnauthorizedRejection | ValidationRejection;

export type RemoveEventAttendeeResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type RemovePushDeviceInput = {
  id: Scalars['PushSubscriptionId']['input'];
};

export type RemovePushDeviceResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type RemoveUserPictureResult = ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type RemoveWishlistCoOwnerResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type RemoveWishlistLogoResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type RenewPublicWishlistLinkResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | Wishlist;

export type RequestEmailChangeInput = {
  /** The code of a login with the linked Google account, when the account has no password */
  googleCode?: InputMaybe<Scalars['String']['input']>;
  newEmail: Scalars['String']['input'];
  /** Asked again to prove who is there, when the account has a password */
  password?: InputMaybe<Scalars['String']['input']>;
};

export type RequestEmailChangeResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type ReservedItem = {
  __typename?: 'ReservedItem';
  description?: Maybe<Scalars['String']['output']>;
  /** Only the events the current user takes part in. */
  events: Array<ReservedItemEvent>;
  /** False when the gift was reserved through the public link of a list the current user is not a member of. */
  hasWishlistAccess: Scalars['Boolean']['output'];
  id: Scalars['ItemId']['output'];
  name: Scalars['String']['output'];
  ownerFirstName: Scalars['String']['output'];
  /** Null without access to the list: its public page only shows the first name. */
  ownerLastName?: Maybe<Scalars['String']['output']>;
  pictureUrl?: Maybe<Scalars['String']['output']>;
  /** When the current user marked the gift as bought. */
  purchasedAt?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  takenAt: Scalars['String']['output'];
  takers: Array<ReservedItemTaker>;
  url?: Maybe<Scalars['String']['output']>;
  wishlistId: Scalars['WishlistId']['output'];
  /** The secret of the public link of the list. Null when the list is not public, or no longer. */
  wishlistPublicToken?: Maybe<Scalars['String']['output']>;
  wishlistTitle: Scalars['String']['output'];
};

export type ReservedItemEvent = {
  __typename?: 'ReservedItemEvent';
  eventDate: Scalars['String']['output'];
  id: Scalars['EventId']['output'];
  title: Scalars['String']['output'];
};

export enum ReservedItemPeriod {
  All = 'ALL',
  Past = 'PAST',
  Reserved = 'RESERVED'
}

/** One of the reservers of a gift the current user reserved. Anonymous like an ItemTaker: the identity fields are then null. */
export type ReservedItemTaker = {
  __typename?: 'ReservedItemTaker';
  firstName?: Maybe<Scalars['String']['output']>;
  isAnonymous: Scalars['Boolean']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
  pictureUrl?: Maybe<Scalars['String']['output']>;
  purchasedAt?: Maybe<Scalars['String']['output']>;
  takenAt: Scalars['String']['output'];
  userId?: Maybe<Scalars['UserId']['output']>;
};

export type ResetPasswordInput = {
  email: Scalars['String']['input'];
  newPassword: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type ResetPasswordResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type RevealMySecretSantaDrawResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | VoidOutput;

export type RevokeSessionInput = {
  sessionId: Scalars['UserSessionId']['input'];
};

export type RevokeSessionResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type ScanItemUrlInput = {
  url: Scalars['String']['input'];
};

export type ScanItemUrlOutput = {
  __typename?: 'ScanItemUrlOutput';
  pictureUrl?: Maybe<Scalars['String']['output']>;
};

export type ScanItemUrlResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | ScanItemUrlOutput | UnauthorizedRejection | ValidationRejection;

export type SearchUsersOutput = {
  __typename?: 'SearchUsersOutput';
  users: Array<User>;
};

export type SearchUsersResult = ForbiddenRejection | InternalErrorRejection | SearchUsersOutput | UnauthorizedRejection | ValidationRejection;

export type SecretSanta = {
  __typename?: 'SecretSanta';
  budget?: Maybe<Scalars['Int']['output']>;
  createdAt: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  event: Event;
  eventId: Scalars['EventId']['output'];
  id: Scalars['SecretSantaId']['output'];
  /**
   * The secret of the invitation link, for a Secret Santa without an event: anyone holding it can join before the draw.
   * Null when the link is closed, and for someone who does not organize the Secret Santa.
   */
  shareToken?: Maybe<Scalars['String']['output']>;
  status: SecretSantaStatus;
  updatedAt: Scalars['String']['output'];
  users: Array<SecretSantaUser>;
};

/** The draw of one participant, opened from their personal link. */
export type SecretSantaGuestDraw = {
  __typename?: 'SecretSantaGuestDraw';
  budget?: Maybe<Scalars['Int']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  drawnName: Scalars['String']['output'];
  eventDate: Scalars['String']['output'];
  participantName: Scalars['String']['output'];
  title: Scalars['String']['output'];
};

/** What the invitation link shows to anyone holding it: never who takes part. */
export type SecretSantaInvitation = {
  __typename?: 'SecretSantaInvitation';
  budget?: Maybe<Scalars['Int']['output']>;
  /** False once the draw is done or the date has passed. */
  canJoin: Scalars['Boolean']['output'];
  description?: Maybe<Scalars['String']['output']>;
  eventDate: Scalars['String']['output'];
  organizerFirstName: Scalars['String']['output'];
  participantsCount: Scalars['Int']['output'];
  title: Scalars['String']['output'];
};

export type SecretSantaParticipantInput = {
  email: Scalars['String']['input'];
  /** How the organizer calls them: shown until they have an account. */
  name?: InputMaybe<Scalars['String']['input']>;
};

export enum SecretSantaStatus {
  Created = 'CREATED',
  Started = 'STARTED'
}

export type SecretSantaUser = {
  __typename?: 'SecretSantaUser';
  attendee: EventAttendee;
  attendeeId: Scalars['AttendeeId']['output'];
  /** Who they must not draw. Always empty for someone who does not organize the Secret Santa. */
  exclusions: Array<Scalars['SecretSantaUserId']['output']>;
  id: Scalars['SecretSantaUserId']['output'];
};

export type SendEmailVerificationResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | VoidOutput;

export type SendResetPasswordEmailInput = {
  email: Scalars['String']['input'];
};

export type SendResetPasswordEmailResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type SendTestPushNotificationInput = {
  endpoint: Scalars['String']['input'];
};

export type SendTestPushNotificationResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type SetItemsPurchasedInput = {
  itemIds: Array<Scalars['ItemId']['input']>;
  purchased: Scalars['Boolean']['input'];
};

export type SetItemsPurchasedOutput = {
  __typename?: 'SetItemsPurchasedOutput';
  items: Array<ItemPurchaseState>;
};

export type SetItemsPurchasedResult = InternalErrorRejection | NotFoundRejection | SetItemsPurchasedOutput | UnauthorizedRejection | ValidationRejection;

export type SetPublicItemReservationResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | PublicWishlistItem | UnauthorizedRejection;

export type SetSecretSantaJoinLinkResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | VoidOutput;

export type SetSignupSourceInput = {
  detail?: InputMaybe<Scalars['String']['input']>;
  source: SignupSource;
};

export type SetSignupSourceResult = CurrentUser | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type SetWishlistPublicResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | Wishlist;

export enum SignupSource {
  Friends = 'FRIENDS',
  Google = 'GOOGLE',
  Other = 'OTHER',
  Social = 'SOCIAL'
}

export type StartSecretSantaResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

/** The subscription of a browser that still has push on, sent again on each visit */
export type SyncPushSubscriptionInput = {
  auth: Scalars['String']['input'];
  endpoint: Scalars['String']['input'];
  p256dh: Scalars['String']['input'];
};

export type SyncPushSubscriptionResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | PushDevice | UnauthorizedRejection | ValidationRejection;

export type ToggleItemOutput = {
  __typename?: 'ToggleItemOutput';
  takers: Array<ItemTaker>;
};

export type ToggleItemResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | ToggleItemOutput | UnauthorizedRejection | ValidationRejection;

export type TurnOffNotificationInput = {
  /** From the link of the email */
  token: Scalars['String']['input'];
  type: NotificationType;
};

export type TurnOffNotificationResult = BusinessRuleRejection | InternalErrorRejection | NotFoundRejection | ValidationRejection | VoidOutput;

export type UnauthorizedRejection = {
  __typename?: 'UnauthorizedRejection';
  message: Scalars['String']['output'];
};

export type UnlinkCurrentUserAccountResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UnlinkWishlistFromEventResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UnregisterPushSubscriptionInput = {
  endpoint: Scalars['String']['input'];
};

export type UnregisterPushSubscriptionResult = ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateEventAttendeeRoleResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateEventInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  eventDate: Scalars['String']['input'];
  icon?: InputMaybe<Scalars['String']['input']>;
  title: Scalars['String']['input'];
};

export type UpdateEventResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateItemInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  pictureUrl?: InputMaybe<Scalars['String']['input']>;
  score?: InputMaybe<Scalars['Int']['input']>;
  url?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateItemResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateNotificationPreferenceInput = {
  channel: NotificationChannel;
  type: NotificationType;
};

export type UpdateNotificationPreferenceResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotificationPreference | UnauthorizedRejection | ValidationRejection;

export type UpdateSecretSantaInput = {
  budget?: InputMaybe<Scalars['Int']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateSecretSantaResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateSecretSantaUserInput = {
  exclusions: Array<Scalars['SecretSantaUserId']['input']>;
};

export type UpdateSecretSantaUserResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateUserPictureFromAccountInput = {
  accountId: Scalars['UserAccountId']['input'];
};

export type UpdateUserPictureFromAccountResult = ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

export type UpdateUserProfileInput = {
  birthday?: InputMaybe<Scalars['String']['input']>;
  firstname: Scalars['String']['input'];
  lastname: Scalars['String']['input'];
};

export type UpdateUserProfileResult = CurrentUser | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type UpdateWishlistInput = {
  /** Null removes it, left out it does not change. */
  description?: InputMaybe<Scalars['String']['input']>;
  /** Null removes it, left out it does not change. */
  occasion?: InputMaybe<WishlistOccasion>;
  /** YYYY-MM-DD. Null removes it, left out it does not change. */
  occasionDate?: InputMaybe<Scalars['String']['input']>;
  /** Left out it does not change. */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateWishlistResult = ForbiddenRejection | InternalErrorRejection | NotFoundRejection | UnauthorizedRejection | ValidationRejection | VoidOutput;

/**
 * What any other user may know about a user: never add private data here, it is sent to every
 * attendee, wishlist owner or picker that shows this user. Put it on CurrentUser instead.
 */
export type User = {
  __typename?: 'User';
  /** Null, except for that user, the organizers of an event they attend and the admins of the site */
  email?: Maybe<Scalars['String']['output']>;
  firstName: Scalars['String']['output'];
  id: Scalars['UserId']['output'];
  lastName: Scalars['String']['output'];
  pictureUrl?: Maybe<Scalars['String']['output']>;
};

export type UserAccount = {
  __typename?: 'UserAccount';
  createdAt: Scalars['String']['output'];
  email: Scalars['String']['output'];
  id: Scalars['UserAccountId']['output'];
  pictureUrl?: Maybe<Scalars['String']['output']>;
  provider: UserAccountProvider;
  updatedAt: Scalars['String']['output'];
};

export enum UserAccountProvider {
  Facebook = 'FACEBOOK',
  Google = 'GOOGLE',
  Password = 'PASSWORD'
}

export enum UserAuthorities {
  RoleAdmin = 'ROLE_ADMIN',
  RoleSuperadmin = 'ROLE_SUPERADMIN',
  RoleUser = 'ROLE_USER'
}

export type UserByEmailOutput = {
  __typename?: 'UserByEmailOutput';
  /** The enabled account owning that exact email, other than the current user; null otherwise */
  user?: Maybe<User>;
};

export type UserByEmailResult = BusinessRuleRejection | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | UserByEmailOutput | ValidationRejection;

export type UserFull = {
  __typename?: 'UserFull';
  accounts: Array<UserAccount>;
  authorities: Array<UserAuthorities>;
  birthday?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['String']['output'];
  email: Scalars['String']['output'];
  /**
   * When the address was proven to belong to the user, null while it is not. Equal to `createdAt` when it was
   * taken as proven from the sign-up: a Google account, or an account older than this check
   */
  emailVerifiedAt?: Maybe<Scalars['String']['output']>;
  firstName: Scalars['String']['output'];
  id: Scalars['UserId']['output'];
  isEnabled: Scalars['Boolean']['output'];
  lastName: Scalars['String']['output'];
  /** Every notification type with the channel the user chose, in display order */
  notificationPreferences: Array<NotificationPreference>;
  pictureUrl?: Maybe<Scalars['String']['output']>;
  /** The browsers that receive the user's push notifications, oldest first; empty when push is off everywhere */
  pushDevices: Array<PushDevice>;
  sessions: Array<UserSession>;
  signupSource?: Maybe<SignupSource>;
  signupSourceDetail?: Maybe<Scalars['String']['output']>;
  updatedAt: Scalars['String']['output'];
};

export type UserSession = {
  __typename?: 'UserSession';
  createdAt: Scalars['String']['output'];
  current: Scalars['Boolean']['output'];
  device: UserSessionDevice;
  expiresAt: Scalars['String']['output'];
  id: Scalars['UserSessionId']['output'];
  ip?: Maybe<Scalars['String']['output']>;
  lastUsedAt: Scalars['String']['output'];
};

export type UserSessionDevice = {
  __typename?: 'UserSessionDevice';
  browser: Scalars['String']['output'];
  browserVersion?: Maybe<Scalars['String']['output']>;
  label: Scalars['String']['output'];
  model?: Maybe<Scalars['String']['output']>;
  os: Scalars['String']['output'];
  osVersion?: Maybe<Scalars['String']['output']>;
  type: UserSessionDeviceType;
  vendor?: Maybe<Scalars['String']['output']>;
};

export enum UserSessionDeviceType {
  Desktop = 'DESKTOP',
  Mobile = 'MOBILE',
  Tablet = 'TABLET',
  Unknown = 'UNKNOWN'
}

export type ValidationRejection = {
  __typename?: 'ValidationRejection';
  errors: Array<FieldError>;
};

export type VerifyEmailInput = {
  verificationCode: Scalars['String']['input'];
};

export type VerifyEmailResult = BusinessRuleRejection | CurrentUser | ForbiddenRejection | InternalErrorRejection | UnauthorizedRejection | ValidationRejection;

export type VoidOutput = {
  __typename?: 'VoidOutput';
  success: Scalars['Boolean']['output'];
};

export type Wishlist = {
  __typename?: 'Wishlist';
  coOwner?: Maybe<User>;
  coOwnerId?: Maybe<Scalars['UserId']['output']>;
  createdAt: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  eventIds: Array<Scalars['EventId']['output']>;
  events: Array<Event>;
  id: Scalars['WishlistId']['output'];
  /** Anyone holding the link can read the list. */
  isPublic: Scalars['Boolean']['output'];
  items: Array<Item>;
  logoUrl?: Maybe<Scalars['String']['output']>;
  mode: WishlistMode;
  occasion?: Maybe<WishlistOccasion>;
  /** YYYY-MM-DD */
  occasionDate?: Maybe<Scalars['String']['output']>;
  owner: User;
  ownerId: Scalars['UserId']['output'];
  /** The secret of the public link; null while the list is private. */
  publicToken?: Maybe<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  updatedAt: Scalars['String']['output'];
};

/** What the managers (owner and co-owner) of a list see. The participants see the list and who reserved what in both modes. */
export enum WishlistMode {
  /** The managers see everything, like the participants. A list managed for someone else; allows a co-owner. */
  Shared = 'SHARED',
  /** The managers do not see who reserved what, nor the items suggested by the others. A list for oneself. */
  Surprise = 'SURPRISE'
}

/** What a public list is for. */
export enum WishlistOccasion {
  Birth = 'BIRTH',
  Birthday = 'BIRTHDAY',
  Housewarming = 'HOUSEWARMING',
  Other = 'OTHER',
  Wedding = 'WEDDING'
}
