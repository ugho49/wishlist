import type { Ids } from '@wishlist/common'
import type * as Types from './types';

import { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
import { useQuery, useMutation, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { fetchGql } from '../fetcher';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type AdminDashboardUsersStatsQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminDashboardUsersStatsQuery = { adminUsersStats:
    | { __typename: 'AdminUsersStats', totalCount: number, enabledCount: number, adminCount: number, createdByMonth: Array<{ month: string, count: number }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminDashboardEventsStatsQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminDashboardEventsStatsQuery = { adminEventsStats:
    | { __typename: 'AdminEventsStats', totalCount: number, upcomingCount: number, pastCount: number, createdByMonth: Array<{ month: string, count: number }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminDashboardQueuesQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminDashboardQueuesQuery = { adminQueues:
    | { __typename: 'AdminQueues', dashboardUrl: string | null, waitingMailsCount: number, lostMailsCount: number }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminNewsProgressFragment = { subject: string, receivedCount: number, remainingCount: number, dailyLimit: number, startedAt: string | null, nextBatchAt: string };

export type AdminNewsQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminNewsQuery = { adminNews:
    | { __typename: 'AdminNews', subject: string, receivedCount: number, remainingCount: number, dailyLimit: number, startedAt: string | null, nextBatchAt: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminSetNewsSendingMutationVariables = Exact<{
  active: boolean;
}>;


export type AdminSetNewsSendingMutation = { adminSetNewsSending:
    | { __typename: 'AdminNews', subject: string, receivedCount: number, remainingCount: number, dailyLimit: number, startedAt: string | null, nextBatchAt: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminSendTestNewsMutationVariables = Exact<{ [key: string]: never; }>;


export type AdminSendTestNewsMutation = { adminSendTestNews:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput' }
   };

export type AuthLoginMutationVariables = Exact<{
  input: Types.LoginInput;
}>;


export type AuthLoginMutation = { login:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'LoginOutput', accessToken: string, refreshToken: string }
    | { __typename: 'UnauthorizedRejection', message: string }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type AuthLoginWithGoogleMutationVariables = Exact<{
  input: Types.LoginWithGoogleInput;
}>;


export type AuthLoginWithGoogleMutation = { loginWithGoogle:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'LoginWithGoogleOutput', accessToken: string, refreshToken: string, newUserCreated: boolean | null, linkedToExistingUser: boolean | null }
    | { __typename: 'UnauthorizedRejection', message: string }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type AuthRefreshSessionMutationVariables = Exact<{
  input: Types.RefreshSessionInput;
}>;


export type AuthRefreshSessionMutation = { refreshSession:
    | { __typename: 'BusinessRuleRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'LoginOutput', accessToken: string, refreshToken: string }
    | { __typename: 'UnauthorizedRejection', message: string }
    | { __typename: 'ValidationRejection' }
   };

export type AuthLogoutMutationVariables = Exact<{
  input: Types.LogoutInput;
}>;


export type AuthLogoutMutation = { logout:
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AuthRegisterUserMutationVariables = Exact<{
  input: Types.RegisterUserInput;
}>;


export type AuthRegisterUserMutation = { registerUser:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'CurrentUser', id: Ids["UserId"], email: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type AuthSendResetPasswordEmailMutationVariables = Exact<{
  input: Types.SendResetPasswordEmailInput;
}>;


export type AuthSendResetPasswordEmailMutation = { sendResetPasswordEmail:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AuthResetPasswordMutationVariables = Exact<{
  input: Types.ResetPasswordInput;
}>;


export type AuthResetPasswordMutation = { resetPassword:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AuthConfirmEmailChangeMutationVariables = Exact<{
  input: Types.ConfirmEmailChangeInput;
}>;


export type AuthConfirmEmailChangeMutation = { confirmEmailChange:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AuthRefuseEmailChangeMutationVariables = Exact<{
  input: Types.RefuseEmailChangeInput;
}>;


export type AuthRefuseEmailChangeMutation = { refuseEmailChange:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type VerifyEmailMutationVariables = Exact<{
  input: Types.VerifyEmailInput;
}>;


export type VerifyEmailMutation = { verifyEmail:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'CurrentUser', id: Ids["UserId"], isEmailVerified: boolean }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type SendEmailVerificationMutationVariables = Exact<{ [key: string]: never; }>;


export type SendEmailVerificationMutation = { sendEmailVerification:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput' }
   };

export type EventListPageGetEventsQueryVariables = Exact<{
  filters: Types.EventPaginationFilters;
}>;


export type EventListPageGetEventsQuery = { events:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetEventsPagedResponse', data: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, wishlistIds: Array<Ids["WishlistId"]>, attendees: Array<{ id: Ids["AttendeeId"] }> }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type CreateEventMutationVariables = Exact<{
  input: Types.CreateEventInput;
}>;


export type CreateEventMutation = { createEvent:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'Event', id: Ids["EventId"] }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type UpdateEventMutationVariables = Exact<{
  id: Ids["EventId"];
  input: Types.UpdateEventInput;
}>;


export type UpdateEventMutation = { updateEvent:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type DeleteEventMutationVariables = Exact<{
  id: Ids["EventId"];
}>;


export type DeleteEventMutation = { deleteEvent:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AddEventAttendeeMutationVariables = Exact<{
  eventId: Ids["EventId"];
  input: Types.AddEventAttendeeInput;
}>;


export type AddEventAttendeeMutation = { addEventAttendee:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'EventAttendee', id: Ids["AttendeeId"] }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type RemoveEventAttendeeMutationVariables = Exact<{
  eventId: Ids["EventId"];
  attendeeId: Ids["AttendeeId"];
}>;


export type RemoveEventAttendeeMutation = { removeEventAttendee:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type UpdateEventAttendeeRoleMutationVariables = Exact<{
  eventId: Ids["EventId"];
  attendeeId: Ids["AttendeeId"];
  role: Types.AttendeeRole;
}>;


export type UpdateEventAttendeeRoleMutation = { updateEventAttendeeRole:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type EventPageGetEventQueryVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type EventPageGetEventQuery = { event:
    | { __typename: 'Event', id: Ids["EventId"], title: string, description: string | null, icon: string | null, eventDate: string, kind: Types.EventKind, attendees: Array<{ id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null }>, wishlists: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, mode: Types.WishlistMode, owner: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } }>, secretSanta: { id: Ids["SecretSantaId"], description: string | null, budget: number | null, status: Types.SecretSantaStatus, updatedAt: string, users: Array<{ id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"] }> } | null }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection' }
   | null };

export type EventAttendeesWithoutWishlistQueryVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type EventAttendeesWithoutWishlistQuery = { event:
    | { __typename: 'Event', id: Ids["EventId"], attendeesWithoutWishlist: Array<{ id: Ids["AttendeeId"], pendingEmail: string | null, lastRemindedAt: string | null, canBeReminded: boolean, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
   | null };

export type RemindEventAttendeesMutationVariables = Exact<{
  eventId: Ids["EventId"];
  attendeeIds: Array<Ids["AttendeeId"]> | Ids["AttendeeId"];
}>;


export type RemindEventAttendeesMutation = { remindEventAttendees:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'RemindEventAttendeesOutput', remindedCount: number }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type EventSelectAvailableEventsQueryVariables = Exact<{
  filters: Types.EventPaginationFilters;
}>;


export type EventSelectAvailableEventsQuery = { events:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetEventsPagedResponse', data: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, kind: Types.EventKind, myRole: Types.AttendeeRole | null, secretSanta: { id: Ids["SecretSantaId"] } | null }> }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminEventListEventsQueryVariables = Exact<{
  filters: Types.AdminEventPaginationFilters;
}>;


export type AdminEventListEventsQuery = { adminEvents:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetEventsPagedResponse', data: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, wishlistIds: Array<Ids["WishlistId"]>, createdAt: string, attendees: Array<{ id: Ids["AttendeeId"], role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string } | null }>, secretSanta: { id: Ids["SecretSantaId"], status: Types.SecretSantaStatus } | null }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type AdminEventGetEventQueryVariables = Exact<{
  id: Ids["EventId"];
}>;


export type AdminEventGetEventQuery = { adminEvent:
    | { __typename: 'Event', id: Ids["EventId"], title: string, description: string | null, icon: string | null, eventDate: string, kind: Types.EventKind, createdAt: string, attendees: Array<{ id: Ids["AttendeeId"], pendingEmail: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null }>, wishlists: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, mode: Types.WishlistMode, createdAt: string, owner: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null }, coOwner: { id: Ids["UserId"], firstName: string, lastName: string } | null }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type AdminEventsStatsQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminEventsStatsQuery = { adminEventsStats:
    | { __typename: 'AdminEventsStats', totalCount: number, upcomingCount: number, pastCount: number }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminUpdateEventMutationVariables = Exact<{
  id: Ids["EventId"];
  input: Types.UpdateEventInput;
}>;


export type AdminUpdateEventMutation = { adminUpdateEvent:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminDeleteEventMutationVariables = Exact<{
  id: Ids["EventId"];
}>;


export type AdminDeleteEventMutation = { adminDeleteEvent:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminDeleteEventAttendeeMutationVariables = Exact<{
  eventId: Ids["EventId"];
  attendeeId: Ids["AttendeeId"];
}>;


export type AdminDeleteEventAttendeeMutation = { adminDeleteEventAttendee:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminUpdateEventAttendeeRoleMutationVariables = Exact<{
  eventId: Ids["EventId"];
  attendeeId: Ids["AttendeeId"];
  role: Types.AttendeeRole;
}>;


export type AdminUpdateEventAttendeeRoleMutation = { adminUpdateEventAttendeeRole:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type ImportableItemsQueryVariables = Exact<{
  wishlistId: Ids["WishlistId"];
}>;


export type ImportableItemsQuery = { importableItems:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetImportableItemsOutput', items: Array<{ id: Ids["ItemId"], name: string, description: string | null, url: string | null, score: number | null, isSuggested: boolean | null, pictureUrl: string | null, createdAt: string, takers: Array<{ userId: Ids["UserId"] | null, takenAt: string, isAnonymous: boolean, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }> }> }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type CreateItemMutationVariables = Exact<{
  input: Types.CreateItemInput;
}>;


export type CreateItemMutation = { createItem:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'Item', id: Ids["ItemId"], name: string, description: string | null, url: string | null, score: number | null, isSuggested: boolean | null, pictureUrl: string | null, createdAt: string, takers: Array<{ userId: Ids["UserId"] | null, takenAt: string, isAnonymous: boolean, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }> }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type UpdateItemMutationVariables = Exact<{
  itemId: Ids["ItemId"];
  input: Types.UpdateItemInput;
}>;


export type UpdateItemMutation = { updateItem:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type DeleteItemMutationVariables = Exact<{
  itemId: Ids["ItemId"];
}>;


export type DeleteItemMutation = { deleteItem:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type ToggleItemMutationVariables = Exact<{
  itemId: Ids["ItemId"];
  reserved: boolean;
}>;


export type ToggleItemMutation = { toggleItem:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'ToggleItemOutput', takers: Array<{ userId: Ids["UserId"] | null, takenAt: string, isAnonymous: boolean, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }> }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type ScanItemUrlMutationVariables = Exact<{
  input: Types.ScanItemUrlInput;
}>;


export type ScanItemUrlMutation = { scanItemUrl:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'ScanItemUrlOutput', pictureUrl: string | null }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type ImportItemsMutationVariables = Exact<{
  input: Types.ImportItemsInput;
}>;


export type ImportItemsMutation = { importItems:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'ImportItemsOutput', items: Array<{ id: Ids["ItemId"], name: string, description: string | null, url: string | null, score: number | null, isSuggested: boolean | null, pictureUrl: string | null, createdAt: string, takers: Array<{ userId: Ids["UserId"] | null, takenAt: string, isAnonymous: boolean, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }> }> }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type ReservedItemsListPageQueryVariables = Exact<{
  filters: Types.MyReservedItemsFilters;
}>;


export type ReservedItemsListPageQuery = { myReservedItems:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetReservedItemsPagedResponse', purchasedCount: number, data: Array<{ id: Ids["ItemId"], name: string, description: string | null, url: string | null, pictureUrl: string | null, takenAt: string, purchasedAt: string | null, wishlistId: Ids["WishlistId"], wishlistTitle: string, hasWishlistAccess: boolean, wishlistPublicToken: string | null, ownerFirstName: string, ownerLastName: string | null, events: Array<{ id: Ids["EventId"], title: string, eventDate: string }>, takers: Array<{ userId: Ids["UserId"] | null, firstName: string | null, lastName: string | null, pictureUrl: string | null, takenAt: string, purchasedAt: string | null, isAnonymous: boolean }> }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type SetItemsPurchasedMutationVariables = Exact<{
  input: Types.SetItemsPurchasedInput;
}>;


export type SetItemsPurchasedMutation = { setItemsPurchased:
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'SetItemsPurchasedOutput', items: Array<{ itemId: Ids["ItemId"], purchasedAt: string | null }> }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type PushDeviceFieldsFragment = { id: Ids["PushSubscriptionId"], service: Types.PushService, createdAt: string, updatedAt: string, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, vendor: string | null, model: string | null, label: string } };

export type NotificationSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type NotificationSettingsQuery = { notificationSettings:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotificationSettings', pushPublicKey: string | null, preferences: Array<{ type: Types.NotificationType, channel: Types.NotificationChannel, canBeDisabled: boolean }>, pushDevices: Array<{ id: Ids["PushSubscriptionId"], service: Types.PushService, createdAt: string, updatedAt: string, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, vendor: string | null, model: string | null, label: string } }> }
    | { __typename: 'UnauthorizedRejection' }
   };

export type UpdateNotificationPreferenceMutationVariables = Exact<{
  input: Types.UpdateNotificationPreferenceInput;
}>;


export type UpdateNotificationPreferenceMutation = { updateNotificationPreference:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotificationPreference', type: Types.NotificationType, channel: Types.NotificationChannel, canBeDisabled: boolean }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type RegisterPushSubscriptionMutationVariables = Exact<{
  input: Types.RegisterPushSubscriptionInput;
}>;


export type RegisterPushSubscriptionMutation = { registerPushSubscription:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'PushDevice', id: Ids["PushSubscriptionId"], service: Types.PushService, createdAt: string, updatedAt: string, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, vendor: string | null, model: string | null, label: string } }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type SyncPushSubscriptionMutationVariables = Exact<{
  input: Types.SyncPushSubscriptionInput;
}>;


export type SyncPushSubscriptionMutation = { syncPushSubscription:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'PushDevice', id: Ids["PushSubscriptionId"], service: Types.PushService, createdAt: string, updatedAt: string, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, vendor: string | null, model: string | null, label: string } }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type UnregisterPushSubscriptionMutationVariables = Exact<{
  input: Types.UnregisterPushSubscriptionInput;
}>;


export type UnregisterPushSubscriptionMutation = { unregisterPushSubscription:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput' }
   };

export type RemovePushDeviceMutationVariables = Exact<{
  input: Types.RemovePushDeviceInput;
}>;


export type RemovePushDeviceMutation = { removePushDevice:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput' }
   };

export type SendTestPushNotificationMutationVariables = Exact<{
  input: Types.SendTestPushNotificationInput;
}>;


export type SendTestPushNotificationMutation = { sendTestPushNotification:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput' }
   };

export type SecretSantaUserItemFragment = { id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"], exclusions: Array<Ids["SecretSantaUserId"]>, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null } };

export type SecretSantaItemFragment = { id: Ids["SecretSantaId"], eventId: Ids["EventId"], description: string | null, budget: number | null, status: Types.SecretSantaStatus, shareToken: string | null, createdAt: string, updatedAt: string, users: Array<{ id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"], exclusions: Array<Ids["SecretSantaUserId"]>, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null } }> };

export type GetSecretSantaForEventQueryVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type GetSecretSantaForEventQuery = { secretSanta:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'SecretSanta', id: Ids["SecretSantaId"], eventId: Ids["EventId"], description: string | null, budget: number | null, status: Types.SecretSantaStatus, shareToken: string | null, createdAt: string, updatedAt: string, users: Array<{ id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"], exclusions: Array<Ids["SecretSantaUserId"]>, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null } }> }
    | { __typename: 'UnauthorizedRejection' }
   | null };

export type GetMySecretSantaDrawQueryVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type GetMySecretSantaDrawQuery = { mySecretSantaDraw:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'MySecretSantaDraw', revealed: boolean, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null } }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
   | null };

export type RevealMySecretSantaDrawMutationVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type RevealMySecretSantaDrawMutation = { revealMySecretSantaDraw:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type CreateSecretSantaMutationVariables = Exact<{
  input: Types.CreateSecretSantaInput;
}>;


export type CreateSecretSantaMutation = { createSecretSanta:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'SecretSanta', id: Ids["SecretSantaId"], eventId: Ids["EventId"], description: string | null, budget: number | null, status: Types.SecretSantaStatus, shareToken: string | null, createdAt: string, updatedAt: string, users: Array<{ id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"], exclusions: Array<Ids["SecretSantaUserId"]>, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null } }> }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type UpdateSecretSantaMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
  input: Types.UpdateSecretSantaInput;
}>;


export type UpdateSecretSantaMutation = { updateSecretSanta:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type DeleteSecretSantaMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
}>;


export type DeleteSecretSantaMutation = { deleteSecretSanta:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type StartSecretSantaMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
}>;


export type StartSecretSantaMutation = { startSecretSanta:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type CancelSecretSantaMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
}>;


export type CancelSecretSantaMutation = { cancelSecretSanta:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AddSecretSantaUsersMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
  input: Types.AddSecretSantaUsersInput;
}>;


export type AddSecretSantaUsersMutation = { addSecretSantaUsers:
    | { __typename: 'AddSecretSantaUsersOutput', users: Array<{ id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"], exclusions: Array<Ids["SecretSantaUserId"]>, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null } }> }
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type UpdateSecretSantaUserMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
  secretSantaUserId: Ids["SecretSantaUserId"];
  input: Types.UpdateSecretSantaUserInput;
}>;


export type UpdateSecretSantaUserMutation = { updateSecretSantaUser:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type DeleteSecretSantaUserMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
  secretSantaUserId: Ids["SecretSantaUserId"];
}>;


export type DeleteSecretSantaUserMutation = { deleteSecretSantaUser:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type SecretSantaListPageQueryVariables = Exact<{
  filters: Types.PaginationFilters;
}>;


export type SecretSantaListPageQuery = { mySecretSantas:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetSecretSantasPagedResponse', data: Array<{ id: Ids["SecretSantaId"], status: Types.SecretSantaStatus, budget: number | null, description: string | null, users: Array<{ id: Ids["SecretSantaUserId"] }>, event: { id: Ids["EventId"], title: string, icon: string | null, eventDate: string, kind: Types.EventKind } }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type StandaloneSecretSantaPageQueryVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type StandaloneSecretSantaPageQuery = { event:
    | { __typename: 'Event', id: Ids["EventId"], title: string, description: string | null, icon: string | null, eventDate: string, kind: Types.EventKind, attendees: Array<{ id: Ids["AttendeeId"], role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string } | null }>, wishlists: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, mode: Types.WishlistMode, items: Array<{ id: Ids["ItemId"] }>, owner: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection' }
   | null, secretSanta:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'SecretSanta', id: Ids["SecretSantaId"], eventId: Ids["EventId"], description: string | null, budget: number | null, status: Types.SecretSantaStatus, shareToken: string | null, createdAt: string, updatedAt: string, users: Array<{ id: Ids["SecretSantaUserId"], attendeeId: Ids["AttendeeId"], exclusions: Array<Ids["SecretSantaUserId"]>, attendee: { id: Ids["AttendeeId"], status: Types.EventAttendeeStatus, pendingEmail: string | null, pendingName: string | null, role: Types.AttendeeRole, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null } }> }
    | { __typename: 'UnauthorizedRejection' }
   | null };

export type SecretSantaInvitationQueryVariables = Exact<{
  token: string;
}>;


export type SecretSantaInvitationQuery = { secretSantaInvitation:
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'SecretSantaInvitation', title: string, description: string | null, budget: number | null, eventDate: string, organizerFirstName: string, participantsCount: number, canJoin: boolean }
   };

export type SecretSantaGuestDrawQueryVariables = Exact<{
  token: string;
}>;


export type SecretSantaGuestDrawQuery = { secretSantaGuestDraw:
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'SecretSantaGuestDraw', title: string, description: string | null, budget: number | null, eventDate: string, participantName: string, drawnName: string }
   };

export type CreateStandaloneSecretSantaMutationVariables = Exact<{
  input: Types.CreateStandaloneSecretSantaInput;
}>;


export type CreateStandaloneSecretSantaMutation = { createStandaloneSecretSanta:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'SecretSanta', id: Ids["SecretSantaId"], eventId: Ids["EventId"] }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type InviteSecretSantaParticipantsMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
  participants: Array<Types.SecretSantaParticipantInput> | Types.SecretSantaParticipantInput;
}>;


export type InviteSecretSantaParticipantsMutation = { inviteSecretSantaParticipants:
    | { __typename: 'AddSecretSantaUsersOutput', users: Array<{ id: Ids["SecretSantaUserId"] }> }
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type SetSecretSantaJoinLinkMutationVariables = Exact<{
  id: Ids["SecretSantaId"];
  isOpen: boolean;
}>;


export type SetSecretSantaJoinLinkMutation = { setSecretSantaJoinLink:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type OpenMySecretSantaWishlistMutationVariables = Exact<{
  eventId: Ids["EventId"];
}>;


export type OpenMySecretSantaWishlistMutation = { openMySecretSantaWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'Wishlist', id: Ids["WishlistId"] }
   };

export type JoinSecretSantaMutationVariables = Exact<{
  token: string;
}>;


export type JoinSecretSantaMutation = { joinSecretSanta:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'JoinSecretSantaOutput', eventId: Ids["EventId"] }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type GuestInvitationsQueryVariables = Exact<{
  token: string;
}>;


export type GuestInvitationsQuery = { guestInvitations:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'GuestInvitations', invitations: Array<{ eventTitle: string, eventDate: string, hasRunningDraw: boolean }> }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type EraseGuestMutationVariables = Exact<{
  token: string;
}>;


export type EraseGuestMutation = { eraseGuest:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput' }
   };

export type TurnOffNotificationMutationVariables = Exact<{
  input: Types.TurnOffNotificationInput;
}>;


export type TurnOffNotificationMutation = { turnOffNotification:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput' }
   };

export type AdminUserMergeCandidateFieldsFragment = { reservedItemCount: number, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string, birthday: string | null, pictureUrl: string | null, isEnabled: boolean, authorities: Array<Types.UserAuthorities>, createdAt: string, accounts: Array<{ id: Ids["UserAccountId"], provider: Types.UserAccountProvider, email: string, pictureUrl: string | null }> }, events: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, role: Types.AttendeeRole, inSecretSanta: boolean }>, wishlists: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, isCoOwner: boolean, eventIds: Array<Ids["EventId"]>, itemCount: number }> };

export type AdminUserMergePreviewQueryVariables = Exact<{
  sourceUserId: Ids["UserId"];
  targetUserId: Ids["UserId"];
}>;


export type AdminUserMergePreviewQuery = { adminUserMergePreview:
    | { __typename: 'AdminUserMergePreview', source: { reservedItemCount: number, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string, birthday: string | null, pictureUrl: string | null, isEnabled: boolean, authorities: Array<Types.UserAuthorities>, createdAt: string, accounts: Array<{ id: Ids["UserAccountId"], provider: Types.UserAccountProvider, email: string, pictureUrl: string | null }> }, events: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, role: Types.AttendeeRole, inSecretSanta: boolean }>, wishlists: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, isCoOwner: boolean, eventIds: Array<Ids["EventId"]>, itemCount: number }> }, target: { reservedItemCount: number, user: { id: Ids["UserId"], firstName: string, lastName: string, email: string, birthday: string | null, pictureUrl: string | null, isEnabled: boolean, authorities: Array<Types.UserAuthorities>, createdAt: string, accounts: Array<{ id: Ids["UserAccountId"], provider: Types.UserAccountProvider, email: string, pictureUrl: string | null }> }, events: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, role: Types.AttendeeRole, inSecretSanta: boolean }>, wishlists: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, isCoOwner: boolean, eventIds: Array<Ids["EventId"]>, itemCount: number }> } }
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection', message: string }
    | { __typename: 'ValidationRejection' }
   };

export type AdminMergeUsersMutationVariables = Exact<{
  input: Types.AdminMergeUsersInput;
}>;


export type AdminMergeUsersMutation = { adminMergeUsers:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection', message: string }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminUsersListQueryVariables = Exact<{
  input?: Types.AdminGetAllUsersPaginationFilters | null | undefined;
}>;


export type AdminUsersListQuery = { adminUsers:
    | { __typename: 'AdminGetAllUsers', data: Array<{ id: Ids["UserId"], firstName: string, lastName: string, email: string, emailVerifiedAt: string | null, pictureUrl: string | null, isEnabled: boolean, createdAt: string, sessions: Array<{ lastUsedAt: string }>, pushDevices: Array<{ id: Ids["PushSubscriptionId"] }> }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type AdminUserDetailQueryVariables = Exact<{
  userId: Ids["UserId"];
}>;


export type AdminUserDetailQuery = { adminUser:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'UserFull', id: Ids["UserId"], firstName: string, lastName: string, email: string, emailVerifiedAt: string | null, birthday: string | null, signupSource: Types.SignupSource | null, signupSourceDetail: string | null, pictureUrl: string | null, isEnabled: boolean, authorities: Array<Types.UserAuthorities>, createdAt: string, accounts: Array<{ id: Ids["UserAccountId"], provider: Types.UserAccountProvider, email: string, pictureUrl: string | null, createdAt: string }>, sessions: Array<{ id: Ids["UserSessionId"], ip: string | null, createdAt: string, lastUsedAt: string, expiresAt: string, current: boolean, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, label: string } }>, pushDevices: Array<{ id: Ids["PushSubscriptionId"], service: Types.PushService, createdAt: string, updatedAt: string, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, vendor: string | null, model: string | null, label: string } }>, notificationPreferences: Array<{ type: Types.NotificationType, channel: Types.NotificationChannel, canBeDisabled: boolean }> }
    | { __typename: 'ValidationRejection' }
   };

export type AdminUpdateUserProfileMutationVariables = Exact<{
  userId: Ids["UserId"];
  input: Types.AdminUpdateUserProfileInput;
}>;


export type AdminUpdateUserProfileMutation = { adminUpdateUserProfile:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminDeleteUserMutationVariables = Exact<{
  userId: Ids["UserId"];
}>;


export type AdminDeleteUserMutation = { adminDeleteUser:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminRemoveUserPictureMutationVariables = Exact<{
  userId: Ids["UserId"];
}>;


export type AdminRemoveUserPictureMutation = { adminRemoveUserPicture:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminRevokeUserSessionMutationVariables = Exact<{
  userId: Ids["UserId"];
  sessionId: Ids["UserSessionId"];
}>;


export type AdminRevokeUserSessionMutation = { adminRevokeUserSession:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminUsersStatsQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminUsersStatsQuery = { adminUsersStats:
    | { __typename: 'AdminUsersStats', totalCount: number, enabledCount: number, adminCount: number }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type AdminRevokeAllUserSessionsMutationVariables = Exact<{
  userId: Ids["UserId"];
}>;


export type AdminRevokeAllUserSessionsMutation = { adminRevokeAllUserSessions:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminSetUserAdminMutationVariables = Exact<{
  userId: Ids["UserId"];
  isAdmin: boolean;
}>;


export type AdminSetUserAdminMutation = { adminSetUserAdmin:
    | { __typename: 'ForbiddenRejection', message: string }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection', message: string }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminUserPickerQueryVariables = Exact<{
  input?: Types.AdminGetAllUsersPaginationFilters | null | undefined;
}>;


export type AdminUserPickerQuery = { adminUsers:
    | { __typename: 'AdminGetAllUsers', data: Array<{ id: Ids["UserId"], firstName: string, lastName: string, email: string, pictureUrl: string | null }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type UserProfileCurrentUserQueryVariables = Exact<{ [key: string]: never; }>;


export type UserProfileCurrentUserQuery = { currentUser:
    | { __typename: 'CurrentUser', id: Ids["UserId"], email: string, isEmailVerified: boolean, firstName: string, lastName: string, birthday: string | null, signupSource: Types.SignupSource | null, signupSourceDetail: string | null, pictureUrl: string | null, createdAt: string, hasPassword: boolean, accounts: Array<{ id: Ids["UserAccountId"], provider: Types.UserAccountProvider, email: string, pictureUrl: string | null, createdAt: string, updatedAt: string }> | null, sessions: Array<{ id: Ids["UserSessionId"], ip: string | null, createdAt: string, lastUsedAt: string, expiresAt: string, current: boolean, device: { browser: string, browserVersion: string | null, os: string, osVersion: string | null, type: Types.UserSessionDeviceType, label: string } }> | null }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type UserPendingEmailChangeQueryVariables = Exact<{ [key: string]: never; }>;


export type UserPendingEmailChangeQuery = { pendingEmailChange:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'PendingEmailChange', newEmail: string, expiredAt: string }
    | { __typename: 'UnauthorizedRejection' }
   | null };

export type SearchUsersSelectQueryVariables = Exact<{
  keyword: string;
}>;


export type SearchUsersSelectQuery = { searchUsers:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'SearchUsersOutput', users: Array<{ id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null }> }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type UserByEmailQueryVariables = Exact<{
  email: string;
}>;


export type UserByEmailQuery = { userByEmail:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'UserByEmailOutput', user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }
    | { __typename: 'ValidationRejection' }
   };

export type UserClosestFriendsQueryVariables = Exact<{
  limit?: number | null | undefined;
}>;


export type UserClosestFriendsQuery = { closestFriends:
    | { __typename: 'ClosestFriendsOutput', users: Array<{ id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null }> }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type SetSignupSourceMutationVariables = Exact<{
  input: Types.SetSignupSourceInput;
}>;


export type SetSignupSourceMutation = { setSignupSource:
    | { __typename: 'CurrentUser', id: Ids["UserId"], signupSource: Types.SignupSource | null, signupSourceDetail: string | null }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type UpdateUserProfileMutationVariables = Exact<{
  input: Types.UpdateUserProfileInput;
}>;


export type UpdateUserProfileMutation = { updateUserProfile:
    | { __typename: 'CurrentUser', id: Ids["UserId"], firstName: string, lastName: string, birthday: string | null }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type ChangeUserPasswordMutationVariables = Exact<{
  input: Types.ChangeUserPasswordInput;
}>;


export type ChangeUserPasswordMutation = { changeUserPassword:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type LinkCurrentUserWithGoogleMutationVariables = Exact<{
  input: Types.LinkUserToGoogleInput;
}>;


export type LinkCurrentUserWithGoogleMutation = { linkCurrentUserWithGoogle:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'UserAccount', id: Ids["UserAccountId"], provider: Types.UserAccountProvider, email: string, pictureUrl: string | null, createdAt: string, updatedAt: string }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
   };

export type UnlinkCurrentUserAccountMutationVariables = Exact<{
  accountId: Ids["UserAccountId"];
}>;


export type UnlinkCurrentUserAccountMutation = { unlinkCurrentUserAccount:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type UpdateUserPictureFromAccountMutationVariables = Exact<{
  input: Types.UpdateUserPictureFromAccountInput;
}>;


export type UpdateUserPictureFromAccountMutation = { updateUserPictureFromAccount:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type RemoveCurrentUserPictureMutationVariables = Exact<{ [key: string]: never; }>;


export type RemoveCurrentUserPictureMutation = { removeUserPicture:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type RequestUserEmailChangeMutationVariables = Exact<{
  input: Types.RequestEmailChangeInput;
}>;


export type RequestUserEmailChangeMutation = { requestEmailChange:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type DeleteAccountMutationVariables = Exact<{
  input: Types.DeleteAccountInput;
}>;


export type DeleteAccountMutation = { deleteAccount:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type CancelUserEmailChangeMutationVariables = Exact<{ [key: string]: never; }>;


export type CancelUserEmailChangeMutation = { cancelEmailChange:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type RevokeUserSessionMutationVariables = Exact<{
  input: Types.RevokeSessionInput;
}>;


export type RevokeUserSessionMutation = { revokeSession:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection', message: string }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type WishlistListPageQueryVariables = Exact<{
  filters: Types.PaginationFilters;
}>;


export type WishlistListPageQuery = { wishlists:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'GetWishlistsPagedResponse', data: Array<{ id: Ids["WishlistId"], title: string, description: string | null, logoUrl: string | null, mode: Types.WishlistMode, isPublic: boolean, occasion: Types.WishlistOccasion | null, events: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string }> }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
   };

export type UpdateWishlistMutationVariables = Exact<{
  id: Ids["WishlistId"];
  input: Types.UpdateWishlistInput;
}>;


export type UpdateWishlistMutation = { updateWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type DeleteWishlistMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type DeleteWishlistMutation = { deleteWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type LinkWishlistToEventMutationVariables = Exact<{
  id: Ids["WishlistId"];
  eventId: Ids["EventId"];
}>;


export type LinkWishlistToEventMutation = { linkWishlistToEvent:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type UnlinkWishlistFromEventMutationVariables = Exact<{
  id: Ids["WishlistId"];
  eventId: Ids["EventId"];
}>;


export type UnlinkWishlistFromEventMutation = { unlinkWishlistFromEvent:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AddWishlistCoOwnerMutationVariables = Exact<{
  id: Ids["WishlistId"];
  input: Types.AddWishlistCoOwnerInput;
}>;


export type AddWishlistCoOwnerMutation = { addWishlistCoOwner:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type RemoveWishlistCoOwnerMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type RemoveWishlistCoOwnerMutation = { removeWishlistCoOwner:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type RemoveWishlistLogoMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type RemoveWishlistLogoMutation = { removeWishlistLogo:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type WishlistPageQueryVariables = Exact<{
  wishlistId: Ids["WishlistId"];
}>;


export type WishlistPageQuery = { wishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'Wishlist', id: Ids["WishlistId"], title: string, description: string | null, logoUrl: string | null, ownerId: Ids["UserId"], coOwnerId: Ids["UserId"] | null, mode: Types.WishlistMode, isPublic: boolean, publicToken: string | null, occasion: Types.WishlistOccasion | null, occasionDate: string | null, createdAt: string, updatedAt: string, owner: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null }, coOwner: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null, events: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string, kind: Types.EventKind }>, items: Array<{ id: Ids["ItemId"], name: string, description: string | null, url: string | null, score: number | null, isSuggested: boolean | null, pictureUrl: string | null, createdAt: string, takers: Array<{ userId: Ids["UserId"] | null, takenAt: string, isAnonymous: boolean, user: { id: Ids["UserId"], firstName: string, lastName: string, pictureUrl: string | null } | null }> }> }
   | null };

export type AdminListWishlistsForUserQueryVariables = Exact<{
  filters: Types.AdminWishlistPaginationFilters;
}>;


export type AdminListWishlistsForUserQuery = { adminWishlists:
    | { __typename: 'AdminGetWishlists', data: Array<{ id: Ids["WishlistId"], title: string, logoUrl: string | null, coOwnerId: Ids["UserId"] | null, mode: Types.WishlistMode, createdAt: string, events: Array<{ id: Ids["EventId"], title: string }> }>, pagination: { totalPages: number, totalElements: number, pageNumber: number, pageSize: number } }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
   };

export type AdminWishlistGetWishlistQueryVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type AdminWishlistGetWishlistQuery = { adminWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'Wishlist', id: Ids["WishlistId"], title: string, description: string | null, logoUrl: string | null, mode: Types.WishlistMode, createdAt: string, updatedAt: string, owner: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null }, coOwner: { id: Ids["UserId"], firstName: string, lastName: string, email: string | null, pictureUrl: string | null } | null, events: Array<{ id: Ids["EventId"], title: string, icon: string | null, eventDate: string }>, items: Array<{ id: Ids["ItemId"], name: string, url: string | null, score: number | null, isSuggested: boolean | null, pictureUrl: string | null, createdAt: string, takers: Array<{ userId: Ids["UserId"] | null, takenAt: string, user: { id: Ids["UserId"], firstName: string, lastName: string } | null }> }> }
   };

export type AdminUpdateWishlistMutationVariables = Exact<{
  id: Ids["WishlistId"];
  input: Types.UpdateWishlistInput;
}>;


export type AdminUpdateWishlistMutation = { adminUpdateWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminDeleteWishlistMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type AdminDeleteWishlistMutation = { adminDeleteWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminRemoveWishlistLogoMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type AdminRemoveWishlistLogoMutation = { adminRemoveWishlistLogo:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminRemoveWishlistCoOwnerMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type AdminRemoveWishlistCoOwnerMutation = { adminRemoveWishlistCoOwner:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type AdminUpdateWishlistManagementMutationVariables = Exact<{
  id: Ids["WishlistId"];
  input: Types.AdminUpdateWishlistManagementInput;
}>;


export type AdminUpdateWishlistManagementMutation = { adminUpdateWishlistManagement:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode, message: string }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection' }
    | { __typename: 'VoidOutput', success: boolean }
   };

export type PublicItemFragment = { id: Ids["ItemId"], name: string, description: string | null, url: string | null, pictureUrl: string | null, score: number | null, isReserved: boolean, isReservedByMe: boolean };

export type PublicWishlistQueryVariables = Exact<{
  token: string;
}>;


export type PublicWishlistQuery = { publicWishlist:
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'PublicWishlist', title: string, description: string | null, logoUrl: string | null, occasion: Types.WishlistOccasion | null, occasionDate: string | null, mode: Types.WishlistMode, ownerNames: Array<string>, managedWishlistId: Ids["WishlistId"] | null, reservationsHidden: boolean, items: Array<{ id: Ids["ItemId"], name: string, description: string | null, url: string | null, pictureUrl: string | null, score: number | null, isReserved: boolean, isReservedByMe: boolean }> }
   };

export type CreatePublicWishlistMutationVariables = Exact<{
  input: Types.CreatePublicWishlistInput;
}>;


export type CreatePublicWishlistMutation = { createPublicWishlist:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'ValidationRejection', errors: Array<{ field: string, message: string }> }
    | { __typename: 'Wishlist', id: Ids["WishlistId"] }
   };

export type SetWishlistPublicMutationVariables = Exact<{
  id: Ids["WishlistId"];
  isPublic: boolean;
}>;


export type SetWishlistPublicMutation = { setWishlistPublic:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'Wishlist', id: Ids["WishlistId"], isPublic: boolean }
   };

export type RenewPublicWishlistLinkMutationVariables = Exact<{
  id: Ids["WishlistId"];
}>;


export type RenewPublicWishlistLinkMutation = { renewPublicWishlistLink:
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'UnauthorizedRejection' }
    | { __typename: 'Wishlist', id: Ids["WishlistId"] }
   };

export type SetPublicItemReservationMutationVariables = Exact<{
  token: string;
  itemId: Ids["ItemId"];
  reserved: boolean;
}>;


export type SetPublicItemReservationMutation = { setPublicItemReservation:
    | { __typename: 'BusinessRuleRejection', code: Types.BusinessRuleCode }
    | { __typename: 'ForbiddenRejection' }
    | { __typename: 'InternalErrorRejection' }
    | { __typename: 'NotFoundRejection' }
    | { __typename: 'PublicWishlistItem', id: Ids["ItemId"], name: string, description: string | null, url: string | null, pictureUrl: string | null, score: number | null, isReserved: boolean, isReservedByMe: boolean }
    | { __typename: 'UnauthorizedRejection' }
   };


export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const AdminNewsProgressFragmentDoc = new TypedDocumentString(`
    fragment AdminNewsProgress on AdminNews {
  subject
  receivedCount
  remainingCount
  dailyLimit
  startedAt
  nextBatchAt
}
    `, {"fragmentName":"AdminNewsProgress"});
export const PushDeviceFieldsFragmentDoc = new TypedDocumentString(`
    fragment PushDeviceFields on PushDevice {
  id
  service
  device {
    browser
    browserVersion
    os
    osVersion
    type
    vendor
    model
    label
  }
  createdAt
  updatedAt
}
    `, {"fragmentName":"PushDeviceFields"});
export const SecretSantaUserItemFragmentDoc = new TypedDocumentString(`
    fragment SecretSantaUserItem on SecretSantaUser {
  id
  attendeeId
  exclusions
  attendee {
    id
    status
    pendingEmail
    pendingName
    role
    user {
      id
      firstName
      lastName
      email
      pictureUrl
    }
  }
}
    `, {"fragmentName":"SecretSantaUserItem"});
export const SecretSantaItemFragmentDoc = new TypedDocumentString(`
    fragment SecretSantaItem on SecretSanta {
  id
  eventId
  description
  budget
  status
  shareToken
  createdAt
  updatedAt
  users {
    ...SecretSantaUserItem
  }
}
    fragment SecretSantaUserItem on SecretSantaUser {
  id
  attendeeId
  exclusions
  attendee {
    id
    status
    pendingEmail
    pendingName
    role
    user {
      id
      firstName
      lastName
      email
      pictureUrl
    }
  }
}`, {"fragmentName":"SecretSantaItem"});
export const AdminUserMergeCandidateFieldsFragmentDoc = new TypedDocumentString(`
    fragment AdminUserMergeCandidateFields on AdminUserMergeCandidate {
  user {
    id
    firstName
    lastName
    email
    birthday
    pictureUrl
    isEnabled
    authorities
    createdAt
    accounts {
      id
      provider
      email
      pictureUrl
    }
  }
  events {
    id
    title
    icon
    eventDate
    role
    inSecretSanta
  }
  wishlists {
    id
    title
    logoUrl
    isCoOwner
    eventIds
    itemCount
  }
  reservedItemCount
}
    `, {"fragmentName":"AdminUserMergeCandidateFields"});
export const PublicItemFragmentDoc = new TypedDocumentString(`
    fragment PublicItem on PublicWishlistItem {
  id
  name
  description
  url
  pictureUrl
  score
  isReserved
  isReservedByMe
}
    `, {"fragmentName":"PublicItem"});
export const AdminDashboardUsersStatsDocument = new TypedDocumentString(`
    query AdminDashboardUsersStats {
  adminUsersStats {
    __typename
    ... on AdminUsersStats {
      totalCount
      enabledCount
      adminCount
      createdByMonth {
        month
        count
      }
    }
  }
}
    `);

export const useAdminDashboardUsersStatsQuery = <
      TData = AdminDashboardUsersStatsQuery,
      TError = unknown
    >(
      variables?: AdminDashboardUsersStatsQueryVariables,
      options?: Omit<UseQueryOptions<AdminDashboardUsersStatsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminDashboardUsersStatsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminDashboardUsersStatsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminDashboardUsersStats'] : ['AdminDashboardUsersStats', variables],
    queryFn: fetchGql<AdminDashboardUsersStatsQuery, AdminDashboardUsersStatsQueryVariables>(AdminDashboardUsersStatsDocument, variables),
    ...options
  }
    )};

useAdminDashboardUsersStatsQuery.getKey = (variables?: AdminDashboardUsersStatsQueryVariables) => variables === undefined ? ['AdminDashboardUsersStats'] : ['AdminDashboardUsersStats', variables];

useAdminDashboardUsersStatsQuery.rootKey = 'AdminDashboardUsersStats';

export const AdminDashboardEventsStatsDocument = new TypedDocumentString(`
    query AdminDashboardEventsStats {
  adminEventsStats {
    __typename
    ... on AdminEventsStats {
      totalCount
      upcomingCount
      pastCount
      createdByMonth {
        month
        count
      }
    }
  }
}
    `);

export const useAdminDashboardEventsStatsQuery = <
      TData = AdminDashboardEventsStatsQuery,
      TError = unknown
    >(
      variables?: AdminDashboardEventsStatsQueryVariables,
      options?: Omit<UseQueryOptions<AdminDashboardEventsStatsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminDashboardEventsStatsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminDashboardEventsStatsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminDashboardEventsStats'] : ['AdminDashboardEventsStats', variables],
    queryFn: fetchGql<AdminDashboardEventsStatsQuery, AdminDashboardEventsStatsQueryVariables>(AdminDashboardEventsStatsDocument, variables),
    ...options
  }
    )};

useAdminDashboardEventsStatsQuery.getKey = (variables?: AdminDashboardEventsStatsQueryVariables) => variables === undefined ? ['AdminDashboardEventsStats'] : ['AdminDashboardEventsStats', variables];

useAdminDashboardEventsStatsQuery.rootKey = 'AdminDashboardEventsStats';

export const AdminDashboardQueuesDocument = new TypedDocumentString(`
    query AdminDashboardQueues {
  adminQueues {
    __typename
    ... on AdminQueues {
      dashboardUrl
      waitingMailsCount
      lostMailsCount
    }
  }
}
    `);

export const useAdminDashboardQueuesQuery = <
      TData = AdminDashboardQueuesQuery,
      TError = unknown
    >(
      variables?: AdminDashboardQueuesQueryVariables,
      options?: Omit<UseQueryOptions<AdminDashboardQueuesQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminDashboardQueuesQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminDashboardQueuesQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminDashboardQueues'] : ['AdminDashboardQueues', variables],
    queryFn: fetchGql<AdminDashboardQueuesQuery, AdminDashboardQueuesQueryVariables>(AdminDashboardQueuesDocument, variables),
    ...options
  }
    )};

useAdminDashboardQueuesQuery.getKey = (variables?: AdminDashboardQueuesQueryVariables) => variables === undefined ? ['AdminDashboardQueues'] : ['AdminDashboardQueues', variables];

useAdminDashboardQueuesQuery.rootKey = 'AdminDashboardQueues';

export const AdminNewsDocument = new TypedDocumentString(`
    query AdminNews {
  adminNews {
    __typename
    ... on AdminNews {
      ...AdminNewsProgress
    }
  }
}
    fragment AdminNewsProgress on AdminNews {
  subject
  receivedCount
  remainingCount
  dailyLimit
  startedAt
  nextBatchAt
}`);

export const useAdminNewsQuery = <
      TData = AdminNewsQuery,
      TError = unknown
    >(
      variables?: AdminNewsQueryVariables,
      options?: Omit<UseQueryOptions<AdminNewsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminNewsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminNewsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminNews'] : ['AdminNews', variables],
    queryFn: fetchGql<AdminNewsQuery, AdminNewsQueryVariables>(AdminNewsDocument, variables),
    ...options
  }
    )};

useAdminNewsQuery.getKey = (variables?: AdminNewsQueryVariables) => variables === undefined ? ['AdminNews'] : ['AdminNews', variables];

useAdminNewsQuery.rootKey = 'AdminNews';

export const AdminSetNewsSendingDocument = new TypedDocumentString(`
    mutation AdminSetNewsSending($active: Boolean!) {
  adminSetNewsSending(active: $active) {
    __typename
    ... on AdminNews {
      ...AdminNewsProgress
    }
  }
}
    fragment AdminNewsProgress on AdminNews {
  subject
  receivedCount
  remainingCount
  dailyLimit
  startedAt
  nextBatchAt
}`);

export const useAdminSetNewsSendingMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminSetNewsSendingMutation, TError, AdminSetNewsSendingMutationVariables, TContext>) => {
    
    return useMutation<AdminSetNewsSendingMutation, TError, AdminSetNewsSendingMutationVariables, TContext>(
      {
    mutationKey: ['AdminSetNewsSending'],
    mutationFn: (variables?: AdminSetNewsSendingMutationVariables) => fetchGql<AdminSetNewsSendingMutation, AdminSetNewsSendingMutationVariables>(AdminSetNewsSendingDocument, variables)(),
    ...options
  }
    )};

export const AdminSendTestNewsDocument = new TypedDocumentString(`
    mutation AdminSendTestNews {
  adminSendTestNews {
    __typename
  }
}
    `);

export const useAdminSendTestNewsMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminSendTestNewsMutation, TError, AdminSendTestNewsMutationVariables, TContext>) => {
    
    return useMutation<AdminSendTestNewsMutation, TError, AdminSendTestNewsMutationVariables, TContext>(
      {
    mutationKey: ['AdminSendTestNews'],
    mutationFn: (variables?: AdminSendTestNewsMutationVariables) => fetchGql<AdminSendTestNewsMutation, AdminSendTestNewsMutationVariables>(AdminSendTestNewsDocument, variables)(),
    ...options
  }
    )};

export const AuthLoginDocument = new TypedDocumentString(`
    mutation AuthLogin($input: LoginInput!) {
  login(input: $input) {
    __typename
    ... on LoginOutput {
      accessToken
      refreshToken
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on UnauthorizedRejection {
      message
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useAuthLoginMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthLoginMutation, TError, AuthLoginMutationVariables, TContext>) => {
    
    return useMutation<AuthLoginMutation, TError, AuthLoginMutationVariables, TContext>(
      {
    mutationKey: ['AuthLogin'],
    mutationFn: (variables?: AuthLoginMutationVariables) => fetchGql<AuthLoginMutation, AuthLoginMutationVariables>(AuthLoginDocument, variables)(),
    ...options
  }
    )};

export const AuthLoginWithGoogleDocument = new TypedDocumentString(`
    mutation AuthLoginWithGoogle($input: LoginWithGoogleInput!) {
  loginWithGoogle(input: $input) {
    __typename
    ... on LoginWithGoogleOutput {
      accessToken
      refreshToken
      newUserCreated
      linkedToExistingUser
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on UnauthorizedRejection {
      message
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useAuthLoginWithGoogleMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthLoginWithGoogleMutation, TError, AuthLoginWithGoogleMutationVariables, TContext>) => {
    
    return useMutation<AuthLoginWithGoogleMutation, TError, AuthLoginWithGoogleMutationVariables, TContext>(
      {
    mutationKey: ['AuthLoginWithGoogle'],
    mutationFn: (variables?: AuthLoginWithGoogleMutationVariables) => fetchGql<AuthLoginWithGoogleMutation, AuthLoginWithGoogleMutationVariables>(AuthLoginWithGoogleDocument, variables)(),
    ...options
  }
    )};

export const AuthRefreshSessionDocument = new TypedDocumentString(`
    mutation AuthRefreshSession($input: RefreshSessionInput!) {
  refreshSession(input: $input) {
    __typename
    ... on LoginOutput {
      accessToken
      refreshToken
    }
    ... on UnauthorizedRejection {
      message
    }
  }
}
    `);

export const useAuthRefreshSessionMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthRefreshSessionMutation, TError, AuthRefreshSessionMutationVariables, TContext>) => {
    
    return useMutation<AuthRefreshSessionMutation, TError, AuthRefreshSessionMutationVariables, TContext>(
      {
    mutationKey: ['AuthRefreshSession'],
    mutationFn: (variables?: AuthRefreshSessionMutationVariables) => fetchGql<AuthRefreshSessionMutation, AuthRefreshSessionMutationVariables>(AuthRefreshSessionDocument, variables)(),
    ...options
  }
    )};

export const AuthLogoutDocument = new TypedDocumentString(`
    mutation AuthLogout($input: LogoutInput!) {
  logout(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAuthLogoutMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthLogoutMutation, TError, AuthLogoutMutationVariables, TContext>) => {
    
    return useMutation<AuthLogoutMutation, TError, AuthLogoutMutationVariables, TContext>(
      {
    mutationKey: ['AuthLogout'],
    mutationFn: (variables?: AuthLogoutMutationVariables) => fetchGql<AuthLogoutMutation, AuthLogoutMutationVariables>(AuthLogoutDocument, variables)(),
    ...options
  }
    )};

export const AuthRegisterUserDocument = new TypedDocumentString(`
    mutation AuthRegisterUser($input: RegisterUserInput!) {
  registerUser(input: $input) {
    __typename
    ... on CurrentUser {
      id
      email
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useAuthRegisterUserMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthRegisterUserMutation, TError, AuthRegisterUserMutationVariables, TContext>) => {
    
    return useMutation<AuthRegisterUserMutation, TError, AuthRegisterUserMutationVariables, TContext>(
      {
    mutationKey: ['AuthRegisterUser'],
    mutationFn: (variables?: AuthRegisterUserMutationVariables) => fetchGql<AuthRegisterUserMutation, AuthRegisterUserMutationVariables>(AuthRegisterUserDocument, variables)(),
    ...options
  }
    )};

export const AuthSendResetPasswordEmailDocument = new TypedDocumentString(`
    mutation AuthSendResetPasswordEmail($input: SendResetPasswordEmailInput!) {
  sendResetPasswordEmail(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useAuthSendResetPasswordEmailMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthSendResetPasswordEmailMutation, TError, AuthSendResetPasswordEmailMutationVariables, TContext>) => {
    
    return useMutation<AuthSendResetPasswordEmailMutation, TError, AuthSendResetPasswordEmailMutationVariables, TContext>(
      {
    mutationKey: ['AuthSendResetPasswordEmail'],
    mutationFn: (variables?: AuthSendResetPasswordEmailMutationVariables) => fetchGql<AuthSendResetPasswordEmailMutation, AuthSendResetPasswordEmailMutationVariables>(AuthSendResetPasswordEmailDocument, variables)(),
    ...options
  }
    )};

export const AuthResetPasswordDocument = new TypedDocumentString(`
    mutation AuthResetPassword($input: ResetPasswordInput!) {
  resetPassword(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAuthResetPasswordMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthResetPasswordMutation, TError, AuthResetPasswordMutationVariables, TContext>) => {
    
    return useMutation<AuthResetPasswordMutation, TError, AuthResetPasswordMutationVariables, TContext>(
      {
    mutationKey: ['AuthResetPassword'],
    mutationFn: (variables?: AuthResetPasswordMutationVariables) => fetchGql<AuthResetPasswordMutation, AuthResetPasswordMutationVariables>(AuthResetPasswordDocument, variables)(),
    ...options
  }
    )};

export const AuthConfirmEmailChangeDocument = new TypedDocumentString(`
    mutation AuthConfirmEmailChange($input: ConfirmEmailChangeInput!) {
  confirmEmailChange(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAuthConfirmEmailChangeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthConfirmEmailChangeMutation, TError, AuthConfirmEmailChangeMutationVariables, TContext>) => {
    
    return useMutation<AuthConfirmEmailChangeMutation, TError, AuthConfirmEmailChangeMutationVariables, TContext>(
      {
    mutationKey: ['AuthConfirmEmailChange'],
    mutationFn: (variables?: AuthConfirmEmailChangeMutationVariables) => fetchGql<AuthConfirmEmailChangeMutation, AuthConfirmEmailChangeMutationVariables>(AuthConfirmEmailChangeDocument, variables)(),
    ...options
  }
    )};

export const AuthRefuseEmailChangeDocument = new TypedDocumentString(`
    mutation AuthRefuseEmailChange($input: RefuseEmailChangeInput!) {
  refuseEmailChange(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAuthRefuseEmailChangeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AuthRefuseEmailChangeMutation, TError, AuthRefuseEmailChangeMutationVariables, TContext>) => {
    
    return useMutation<AuthRefuseEmailChangeMutation, TError, AuthRefuseEmailChangeMutationVariables, TContext>(
      {
    mutationKey: ['AuthRefuseEmailChange'],
    mutationFn: (variables?: AuthRefuseEmailChangeMutationVariables) => fetchGql<AuthRefuseEmailChangeMutation, AuthRefuseEmailChangeMutationVariables>(AuthRefuseEmailChangeDocument, variables)(),
    ...options
  }
    )};

export const VerifyEmailDocument = new TypedDocumentString(`
    mutation VerifyEmail($input: VerifyEmailInput!) {
  verifyEmail(input: $input) {
    __typename
    ... on CurrentUser {
      id
      isEmailVerified
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useVerifyEmailMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<VerifyEmailMutation, TError, VerifyEmailMutationVariables, TContext>) => {
    
    return useMutation<VerifyEmailMutation, TError, VerifyEmailMutationVariables, TContext>(
      {
    mutationKey: ['VerifyEmail'],
    mutationFn: (variables?: VerifyEmailMutationVariables) => fetchGql<VerifyEmailMutation, VerifyEmailMutationVariables>(VerifyEmailDocument, variables)(),
    ...options
  }
    )};

export const SendEmailVerificationDocument = new TypedDocumentString(`
    mutation SendEmailVerification {
  sendEmailVerification {
    __typename
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useSendEmailVerificationMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SendEmailVerificationMutation, TError, SendEmailVerificationMutationVariables, TContext>) => {
    
    return useMutation<SendEmailVerificationMutation, TError, SendEmailVerificationMutationVariables, TContext>(
      {
    mutationKey: ['SendEmailVerification'],
    mutationFn: (variables?: SendEmailVerificationMutationVariables) => fetchGql<SendEmailVerificationMutation, SendEmailVerificationMutationVariables>(SendEmailVerificationDocument, variables)(),
    ...options
  }
    )};

export const EventListPageGetEventsDocument = new TypedDocumentString(`
    query EventListPageGetEvents($filters: EventPaginationFilters!) {
  events(filters: $filters) {
    __typename
    ... on GetEventsPagedResponse {
      data {
        id
        title
        icon
        eventDate
        attendees {
          id
        }
        wishlistIds
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
    }
  }
}
    `);

export const useEventListPageGetEventsQuery = <
      TData = EventListPageGetEventsQuery,
      TError = unknown
    >(
      variables: EventListPageGetEventsQueryVariables,
      options?: Omit<UseQueryOptions<EventListPageGetEventsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<EventListPageGetEventsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<EventListPageGetEventsQuery, TError, TData>(
      {
    queryKey: ['EventListPageGetEvents', variables],
    queryFn: fetchGql<EventListPageGetEventsQuery, EventListPageGetEventsQueryVariables>(EventListPageGetEventsDocument, variables),
    ...options
  }
    )};

useEventListPageGetEventsQuery.getKey = (variables: EventListPageGetEventsQueryVariables) => ['EventListPageGetEvents', variables];

useEventListPageGetEventsQuery.rootKey = 'EventListPageGetEvents';

export const CreateEventDocument = new TypedDocumentString(`
    mutation CreateEvent($input: CreateEventInput!) {
  createEvent(input: $input) {
    __typename
    ... on Event {
      id
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useCreateEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CreateEventMutation, TError, CreateEventMutationVariables, TContext>) => {
    
    return useMutation<CreateEventMutation, TError, CreateEventMutationVariables, TContext>(
      {
    mutationKey: ['CreateEvent'],
    mutationFn: (variables?: CreateEventMutationVariables) => fetchGql<CreateEventMutation, CreateEventMutationVariables>(CreateEventDocument, variables)(),
    ...options
  }
    )};

export const UpdateEventDocument = new TypedDocumentString(`
    mutation UpdateEvent($id: EventId!, $input: UpdateEventInput!) {
  updateEvent(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useUpdateEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateEventMutation, TError, UpdateEventMutationVariables, TContext>) => {
    
    return useMutation<UpdateEventMutation, TError, UpdateEventMutationVariables, TContext>(
      {
    mutationKey: ['UpdateEvent'],
    mutationFn: (variables?: UpdateEventMutationVariables) => fetchGql<UpdateEventMutation, UpdateEventMutationVariables>(UpdateEventDocument, variables)(),
    ...options
  }
    )};

export const DeleteEventDocument = new TypedDocumentString(`
    mutation DeleteEvent($id: EventId!) {
  deleteEvent(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useDeleteEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<DeleteEventMutation, TError, DeleteEventMutationVariables, TContext>) => {
    
    return useMutation<DeleteEventMutation, TError, DeleteEventMutationVariables, TContext>(
      {
    mutationKey: ['DeleteEvent'],
    mutationFn: (variables?: DeleteEventMutationVariables) => fetchGql<DeleteEventMutation, DeleteEventMutationVariables>(DeleteEventDocument, variables)(),
    ...options
  }
    )};

export const AddEventAttendeeDocument = new TypedDocumentString(`
    mutation AddEventAttendee($eventId: EventId!, $input: AddEventAttendeeInput!) {
  addEventAttendee(eventId: $eventId, input: $input) {
    __typename
    ... on EventAttendee {
      id
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useAddEventAttendeeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AddEventAttendeeMutation, TError, AddEventAttendeeMutationVariables, TContext>) => {
    
    return useMutation<AddEventAttendeeMutation, TError, AddEventAttendeeMutationVariables, TContext>(
      {
    mutationKey: ['AddEventAttendee'],
    mutationFn: (variables?: AddEventAttendeeMutationVariables) => fetchGql<AddEventAttendeeMutation, AddEventAttendeeMutationVariables>(AddEventAttendeeDocument, variables)(),
    ...options
  }
    )};

export const RemoveEventAttendeeDocument = new TypedDocumentString(`
    mutation RemoveEventAttendee($eventId: EventId!, $attendeeId: AttendeeId!) {
  removeEventAttendee(eventId: $eventId, attendeeId: $attendeeId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useRemoveEventAttendeeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RemoveEventAttendeeMutation, TError, RemoveEventAttendeeMutationVariables, TContext>) => {
    
    return useMutation<RemoveEventAttendeeMutation, TError, RemoveEventAttendeeMutationVariables, TContext>(
      {
    mutationKey: ['RemoveEventAttendee'],
    mutationFn: (variables?: RemoveEventAttendeeMutationVariables) => fetchGql<RemoveEventAttendeeMutation, RemoveEventAttendeeMutationVariables>(RemoveEventAttendeeDocument, variables)(),
    ...options
  }
    )};

export const UpdateEventAttendeeRoleDocument = new TypedDocumentString(`
    mutation UpdateEventAttendeeRole($eventId: EventId!, $attendeeId: AttendeeId!, $role: AttendeeRole!) {
  updateEventAttendeeRole(eventId: $eventId, attendeeId: $attendeeId, role: $role) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useUpdateEventAttendeeRoleMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateEventAttendeeRoleMutation, TError, UpdateEventAttendeeRoleMutationVariables, TContext>) => {
    
    return useMutation<UpdateEventAttendeeRoleMutation, TError, UpdateEventAttendeeRoleMutationVariables, TContext>(
      {
    mutationKey: ['UpdateEventAttendeeRole'],
    mutationFn: (variables?: UpdateEventAttendeeRoleMutationVariables) => fetchGql<UpdateEventAttendeeRoleMutation, UpdateEventAttendeeRoleMutationVariables>(UpdateEventAttendeeRoleDocument, variables)(),
    ...options
  }
    )};

export const EventPageGetEventDocument = new TypedDocumentString(`
    query EventPageGetEvent($eventId: EventId!) {
  event(id: $eventId) {
    __typename
    ... on Event {
      id
      title
      description
      icon
      eventDate
      kind
      attendees {
        id
        status
        pendingEmail
        pendingName
        role
        user {
          id
          firstName
          lastName
          email
          pictureUrl
        }
      }
      wishlists {
        id
        title
        logoUrl
        mode
        owner {
          id
          firstName
          lastName
          pictureUrl
        }
      }
      secretSanta {
        id
        description
        budget
        status
        updatedAt
        users {
          id
          attendeeId
        }
      }
    }
    ... on NotFoundRejection {
      message
    }
  }
}
    `);

export const useEventPageGetEventQuery = <
      TData = EventPageGetEventQuery,
      TError = unknown
    >(
      variables: EventPageGetEventQueryVariables,
      options?: Omit<UseQueryOptions<EventPageGetEventQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<EventPageGetEventQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<EventPageGetEventQuery, TError, TData>(
      {
    queryKey: ['EventPageGetEvent', variables],
    queryFn: fetchGql<EventPageGetEventQuery, EventPageGetEventQueryVariables>(EventPageGetEventDocument, variables),
    ...options
  }
    )};

useEventPageGetEventQuery.getKey = (variables: EventPageGetEventQueryVariables) => ['EventPageGetEvent', variables];

useEventPageGetEventQuery.rootKey = 'EventPageGetEvent';

export const EventAttendeesWithoutWishlistDocument = new TypedDocumentString(`
    query EventAttendeesWithoutWishlist($eventId: EventId!) {
  event(id: $eventId) {
    __typename
    ... on Event {
      id
      attendeesWithoutWishlist {
        id
        pendingEmail
        lastRemindedAt
        canBeReminded
        user {
          id
          firstName
          lastName
          pictureUrl
        }
      }
    }
  }
}
    `);

export const useEventAttendeesWithoutWishlistQuery = <
      TData = EventAttendeesWithoutWishlistQuery,
      TError = unknown
    >(
      variables: EventAttendeesWithoutWishlistQueryVariables,
      options?: Omit<UseQueryOptions<EventAttendeesWithoutWishlistQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<EventAttendeesWithoutWishlistQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<EventAttendeesWithoutWishlistQuery, TError, TData>(
      {
    queryKey: ['EventAttendeesWithoutWishlist', variables],
    queryFn: fetchGql<EventAttendeesWithoutWishlistQuery, EventAttendeesWithoutWishlistQueryVariables>(EventAttendeesWithoutWishlistDocument, variables),
    ...options
  }
    )};

useEventAttendeesWithoutWishlistQuery.getKey = (variables: EventAttendeesWithoutWishlistQueryVariables) => ['EventAttendeesWithoutWishlist', variables];

useEventAttendeesWithoutWishlistQuery.rootKey = 'EventAttendeesWithoutWishlist';

export const RemindEventAttendeesDocument = new TypedDocumentString(`
    mutation RemindEventAttendees($eventId: EventId!, $attendeeIds: [AttendeeId!]!) {
  remindEventAttendees(eventId: $eventId, attendeeIds: $attendeeIds) {
    __typename
    ... on RemindEventAttendeesOutput {
      remindedCount
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useRemindEventAttendeesMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RemindEventAttendeesMutation, TError, RemindEventAttendeesMutationVariables, TContext>) => {
    
    return useMutation<RemindEventAttendeesMutation, TError, RemindEventAttendeesMutationVariables, TContext>(
      {
    mutationKey: ['RemindEventAttendees'],
    mutationFn: (variables?: RemindEventAttendeesMutationVariables) => fetchGql<RemindEventAttendeesMutation, RemindEventAttendeesMutationVariables>(RemindEventAttendeesDocument, variables)(),
    ...options
  }
    )};

export const EventSelectAvailableEventsDocument = new TypedDocumentString(`
    query EventSelectAvailableEvents($filters: EventPaginationFilters!) {
  events(filters: $filters) {
    __typename
    ... on GetEventsPagedResponse {
      data {
        id
        title
        icon
        eventDate
        kind
        myRole
        secretSanta {
          id
        }
      }
    }
  }
}
    `);

export const useEventSelectAvailableEventsQuery = <
      TData = EventSelectAvailableEventsQuery,
      TError = unknown
    >(
      variables: EventSelectAvailableEventsQueryVariables,
      options?: Omit<UseQueryOptions<EventSelectAvailableEventsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<EventSelectAvailableEventsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<EventSelectAvailableEventsQuery, TError, TData>(
      {
    queryKey: ['EventSelectAvailableEvents', variables],
    queryFn: fetchGql<EventSelectAvailableEventsQuery, EventSelectAvailableEventsQueryVariables>(EventSelectAvailableEventsDocument, variables),
    ...options
  }
    )};

useEventSelectAvailableEventsQuery.getKey = (variables: EventSelectAvailableEventsQueryVariables) => ['EventSelectAvailableEvents', variables];

useEventSelectAvailableEventsQuery.rootKey = 'EventSelectAvailableEvents';

export const AdminEventListEventsDocument = new TypedDocumentString(`
    query AdminEventListEvents($filters: AdminEventPaginationFilters!) {
  adminEvents(filters: $filters) {
    __typename
    ... on GetEventsPagedResponse {
      data {
        id
        title
        icon
        eventDate
        wishlistIds
        createdAt
        attendees {
          id
          role
          user {
            id
            firstName
            lastName
          }
        }
        secretSanta {
          id
          status
        }
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
    }
  }
}
    `);

export const useAdminEventListEventsQuery = <
      TData = AdminEventListEventsQuery,
      TError = unknown
    >(
      variables: AdminEventListEventsQueryVariables,
      options?: Omit<UseQueryOptions<AdminEventListEventsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminEventListEventsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminEventListEventsQuery, TError, TData>(
      {
    queryKey: ['AdminEventListEvents', variables],
    queryFn: fetchGql<AdminEventListEventsQuery, AdminEventListEventsQueryVariables>(AdminEventListEventsDocument, variables),
    ...options
  }
    )};

useAdminEventListEventsQuery.getKey = (variables: AdminEventListEventsQueryVariables) => ['AdminEventListEvents', variables];

useAdminEventListEventsQuery.rootKey = 'AdminEventListEvents';

export const AdminEventGetEventDocument = new TypedDocumentString(`
    query AdminEventGetEvent($id: EventId!) {
  adminEvent(id: $id) {
    __typename
    ... on Event {
      id
      title
      description
      icon
      eventDate
      kind
      createdAt
      attendees {
        id
        pendingEmail
        role
        user {
          id
          firstName
          lastName
          email
          pictureUrl
        }
      }
      wishlists {
        id
        title
        logoUrl
        mode
        createdAt
        owner {
          id
          firstName
          lastName
          pictureUrl
        }
        coOwner {
          id
          firstName
          lastName
        }
      }
    }
  }
}
    `);

export const useAdminEventGetEventQuery = <
      TData = AdminEventGetEventQuery,
      TError = unknown
    >(
      variables: AdminEventGetEventQueryVariables,
      options?: Omit<UseQueryOptions<AdminEventGetEventQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminEventGetEventQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminEventGetEventQuery, TError, TData>(
      {
    queryKey: ['AdminEventGetEvent', variables],
    queryFn: fetchGql<AdminEventGetEventQuery, AdminEventGetEventQueryVariables>(AdminEventGetEventDocument, variables),
    ...options
  }
    )};

useAdminEventGetEventQuery.getKey = (variables: AdminEventGetEventQueryVariables) => ['AdminEventGetEvent', variables];

useAdminEventGetEventQuery.rootKey = 'AdminEventGetEvent';

export const AdminEventsStatsDocument = new TypedDocumentString(`
    query AdminEventsStats {
  adminEventsStats {
    __typename
    ... on AdminEventsStats {
      totalCount
      upcomingCount
      pastCount
    }
  }
}
    `);

export const useAdminEventsStatsQuery = <
      TData = AdminEventsStatsQuery,
      TError = unknown
    >(
      variables?: AdminEventsStatsQueryVariables,
      options?: Omit<UseQueryOptions<AdminEventsStatsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminEventsStatsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminEventsStatsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminEventsStats'] : ['AdminEventsStats', variables],
    queryFn: fetchGql<AdminEventsStatsQuery, AdminEventsStatsQueryVariables>(AdminEventsStatsDocument, variables),
    ...options
  }
    )};

useAdminEventsStatsQuery.getKey = (variables?: AdminEventsStatsQueryVariables) => variables === undefined ? ['AdminEventsStats'] : ['AdminEventsStats', variables];

useAdminEventsStatsQuery.rootKey = 'AdminEventsStats';

export const AdminUpdateEventDocument = new TypedDocumentString(`
    mutation AdminUpdateEvent($id: EventId!, $input: UpdateEventInput!) {
  adminUpdateEvent(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useAdminUpdateEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminUpdateEventMutation, TError, AdminUpdateEventMutationVariables, TContext>) => {
    
    return useMutation<AdminUpdateEventMutation, TError, AdminUpdateEventMutationVariables, TContext>(
      {
    mutationKey: ['AdminUpdateEvent'],
    mutationFn: (variables?: AdminUpdateEventMutationVariables) => fetchGql<AdminUpdateEventMutation, AdminUpdateEventMutationVariables>(AdminUpdateEventDocument, variables)(),
    ...options
  }
    )};

export const AdminDeleteEventDocument = new TypedDocumentString(`
    mutation AdminDeleteEvent($id: EventId!) {
  adminDeleteEvent(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAdminDeleteEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminDeleteEventMutation, TError, AdminDeleteEventMutationVariables, TContext>) => {
    
    return useMutation<AdminDeleteEventMutation, TError, AdminDeleteEventMutationVariables, TContext>(
      {
    mutationKey: ['AdminDeleteEvent'],
    mutationFn: (variables?: AdminDeleteEventMutationVariables) => fetchGql<AdminDeleteEventMutation, AdminDeleteEventMutationVariables>(AdminDeleteEventDocument, variables)(),
    ...options
  }
    )};

export const AdminDeleteEventAttendeeDocument = new TypedDocumentString(`
    mutation AdminDeleteEventAttendee($eventId: EventId!, $attendeeId: AttendeeId!) {
  adminDeleteEventAttendee(eventId: $eventId, attendeeId: $attendeeId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useAdminDeleteEventAttendeeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminDeleteEventAttendeeMutation, TError, AdminDeleteEventAttendeeMutationVariables, TContext>) => {
    
    return useMutation<AdminDeleteEventAttendeeMutation, TError, AdminDeleteEventAttendeeMutationVariables, TContext>(
      {
    mutationKey: ['AdminDeleteEventAttendee'],
    mutationFn: (variables?: AdminDeleteEventAttendeeMutationVariables) => fetchGql<AdminDeleteEventAttendeeMutation, AdminDeleteEventAttendeeMutationVariables>(AdminDeleteEventAttendeeDocument, variables)(),
    ...options
  }
    )};

export const AdminUpdateEventAttendeeRoleDocument = new TypedDocumentString(`
    mutation AdminUpdateEventAttendeeRole($eventId: EventId!, $attendeeId: AttendeeId!, $role: AttendeeRole!) {
  adminUpdateEventAttendeeRole(
    eventId: $eventId
    attendeeId: $attendeeId
    role: $role
  ) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAdminUpdateEventAttendeeRoleMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminUpdateEventAttendeeRoleMutation, TError, AdminUpdateEventAttendeeRoleMutationVariables, TContext>) => {
    
    return useMutation<AdminUpdateEventAttendeeRoleMutation, TError, AdminUpdateEventAttendeeRoleMutationVariables, TContext>(
      {
    mutationKey: ['AdminUpdateEventAttendeeRole'],
    mutationFn: (variables?: AdminUpdateEventAttendeeRoleMutationVariables) => fetchGql<AdminUpdateEventAttendeeRoleMutation, AdminUpdateEventAttendeeRoleMutationVariables>(AdminUpdateEventAttendeeRoleDocument, variables)(),
    ...options
  }
    )};

export const ImportableItemsDocument = new TypedDocumentString(`
    query ImportableItems($wishlistId: WishlistId!) {
  importableItems(wishlistId: $wishlistId) {
    __typename
    ... on GetImportableItemsOutput {
      items {
        id
        name
        description
        url
        score
        isSuggested
        pictureUrl
        takers {
          userId
          takenAt
          isAnonymous
          user {
            id
            firstName
            lastName
            pictureUrl
          }
        }
        createdAt
      }
    }
  }
}
    `);

export const useImportableItemsQuery = <
      TData = ImportableItemsQuery,
      TError = unknown
    >(
      variables: ImportableItemsQueryVariables,
      options?: Omit<UseQueryOptions<ImportableItemsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<ImportableItemsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<ImportableItemsQuery, TError, TData>(
      {
    queryKey: ['ImportableItems', variables],
    queryFn: fetchGql<ImportableItemsQuery, ImportableItemsQueryVariables>(ImportableItemsDocument, variables),
    ...options
  }
    )};

useImportableItemsQuery.getKey = (variables: ImportableItemsQueryVariables) => ['ImportableItems', variables];

useImportableItemsQuery.rootKey = 'ImportableItems';

export const CreateItemDocument = new TypedDocumentString(`
    mutation CreateItem($input: CreateItemInput!) {
  createItem(input: $input) {
    __typename
    ... on Item {
      id
      name
      description
      url
      score
      isSuggested
      pictureUrl
      takers {
        userId
        takenAt
        isAnonymous
        user {
          id
          firstName
          lastName
          pictureUrl
        }
      }
      createdAt
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useCreateItemMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CreateItemMutation, TError, CreateItemMutationVariables, TContext>) => {
    
    return useMutation<CreateItemMutation, TError, CreateItemMutationVariables, TContext>(
      {
    mutationKey: ['CreateItem'],
    mutationFn: (variables?: CreateItemMutationVariables) => fetchGql<CreateItemMutation, CreateItemMutationVariables>(CreateItemDocument, variables)(),
    ...options
  }
    )};

export const UpdateItemDocument = new TypedDocumentString(`
    mutation UpdateItem($itemId: ItemId!, $input: UpdateItemInput!) {
  updateItem(itemId: $itemId, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useUpdateItemMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateItemMutation, TError, UpdateItemMutationVariables, TContext>) => {
    
    return useMutation<UpdateItemMutation, TError, UpdateItemMutationVariables, TContext>(
      {
    mutationKey: ['UpdateItem'],
    mutationFn: (variables?: UpdateItemMutationVariables) => fetchGql<UpdateItemMutation, UpdateItemMutationVariables>(UpdateItemDocument, variables)(),
    ...options
  }
    )};

export const DeleteItemDocument = new TypedDocumentString(`
    mutation DeleteItem($itemId: ItemId!) {
  deleteItem(itemId: $itemId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useDeleteItemMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<DeleteItemMutation, TError, DeleteItemMutationVariables, TContext>) => {
    
    return useMutation<DeleteItemMutation, TError, DeleteItemMutationVariables, TContext>(
      {
    mutationKey: ['DeleteItem'],
    mutationFn: (variables?: DeleteItemMutationVariables) => fetchGql<DeleteItemMutation, DeleteItemMutationVariables>(DeleteItemDocument, variables)(),
    ...options
  }
    )};

export const ToggleItemDocument = new TypedDocumentString(`
    mutation ToggleItem($itemId: ItemId!, $reserved: Boolean!) {
  toggleItem(itemId: $itemId, reserved: $reserved) {
    __typename
    ... on ToggleItemOutput {
      takers {
        userId
        takenAt
        isAnonymous
        user {
          id
          firstName
          lastName
          pictureUrl
        }
      }
    }
  }
}
    `);

export const useToggleItemMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<ToggleItemMutation, TError, ToggleItemMutationVariables, TContext>) => {
    
    return useMutation<ToggleItemMutation, TError, ToggleItemMutationVariables, TContext>(
      {
    mutationKey: ['ToggleItem'],
    mutationFn: (variables?: ToggleItemMutationVariables) => fetchGql<ToggleItemMutation, ToggleItemMutationVariables>(ToggleItemDocument, variables)(),
    ...options
  }
    )};

export const ScanItemUrlDocument = new TypedDocumentString(`
    mutation ScanItemUrl($input: ScanItemUrlInput!) {
  scanItemUrl(input: $input) {
    __typename
    ... on ScanItemUrlOutput {
      pictureUrl
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useScanItemUrlMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<ScanItemUrlMutation, TError, ScanItemUrlMutationVariables, TContext>) => {
    
    return useMutation<ScanItemUrlMutation, TError, ScanItemUrlMutationVariables, TContext>(
      {
    mutationKey: ['ScanItemUrl'],
    mutationFn: (variables?: ScanItemUrlMutationVariables) => fetchGql<ScanItemUrlMutation, ScanItemUrlMutationVariables>(ScanItemUrlDocument, variables)(),
    ...options
  }
    )};

export const ImportItemsDocument = new TypedDocumentString(`
    mutation ImportItems($input: ImportItemsInput!) {
  importItems(input: $input) {
    __typename
    ... on ImportItemsOutput {
      items {
        id
        name
        description
        url
        score
        isSuggested
        pictureUrl
        takers {
          userId
          takenAt
          isAnonymous
          user {
            id
            firstName
            lastName
            pictureUrl
          }
        }
        createdAt
      }
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useImportItemsMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<ImportItemsMutation, TError, ImportItemsMutationVariables, TContext>) => {
    
    return useMutation<ImportItemsMutation, TError, ImportItemsMutationVariables, TContext>(
      {
    mutationKey: ['ImportItems'],
    mutationFn: (variables?: ImportItemsMutationVariables) => fetchGql<ImportItemsMutation, ImportItemsMutationVariables>(ImportItemsDocument, variables)(),
    ...options
  }
    )};

export const ReservedItemsListPageDocument = new TypedDocumentString(`
    query ReservedItemsListPage($filters: MyReservedItemsFilters!) {
  myReservedItems(filters: $filters) {
    __typename
    ... on GetReservedItemsPagedResponse {
      data {
        id
        name
        description
        url
        pictureUrl
        takenAt
        purchasedAt
        wishlistId
        wishlistTitle
        hasWishlistAccess
        wishlistPublicToken
        ownerFirstName
        ownerLastName
        events {
          id
          title
          eventDate
        }
        takers {
          userId
          firstName
          lastName
          pictureUrl
          takenAt
          purchasedAt
          isAnonymous
        }
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
      purchasedCount
    }
  }
}
    `);

export const useReservedItemsListPageQuery = <
      TData = ReservedItemsListPageQuery,
      TError = unknown
    >(
      variables: ReservedItemsListPageQueryVariables,
      options?: Omit<UseQueryOptions<ReservedItemsListPageQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<ReservedItemsListPageQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<ReservedItemsListPageQuery, TError, TData>(
      {
    queryKey: ['ReservedItemsListPage', variables],
    queryFn: fetchGql<ReservedItemsListPageQuery, ReservedItemsListPageQueryVariables>(ReservedItemsListPageDocument, variables),
    ...options
  }
    )};

useReservedItemsListPageQuery.getKey = (variables: ReservedItemsListPageQueryVariables) => ['ReservedItemsListPage', variables];

useReservedItemsListPageQuery.rootKey = 'ReservedItemsListPage';

export const SetItemsPurchasedDocument = new TypedDocumentString(`
    mutation SetItemsPurchased($input: SetItemsPurchasedInput!) {
  setItemsPurchased(input: $input) {
    __typename
    ... on SetItemsPurchasedOutput {
      items {
        itemId
        purchasedAt
      }
    }
  }
}
    `);

export const useSetItemsPurchasedMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SetItemsPurchasedMutation, TError, SetItemsPurchasedMutationVariables, TContext>) => {
    
    return useMutation<SetItemsPurchasedMutation, TError, SetItemsPurchasedMutationVariables, TContext>(
      {
    mutationKey: ['SetItemsPurchased'],
    mutationFn: (variables?: SetItemsPurchasedMutationVariables) => fetchGql<SetItemsPurchasedMutation, SetItemsPurchasedMutationVariables>(SetItemsPurchasedDocument, variables)(),
    ...options
  }
    )};

export const NotificationSettingsDocument = new TypedDocumentString(`
    query NotificationSettings {
  notificationSettings {
    __typename
    ... on NotificationSettings {
      preferences {
        type
        channel
        canBeDisabled
      }
      pushPublicKey
      pushDevices {
        ...PushDeviceFields
      }
    }
  }
}
    fragment PushDeviceFields on PushDevice {
  id
  service
  device {
    browser
    browserVersion
    os
    osVersion
    type
    vendor
    model
    label
  }
  createdAt
  updatedAt
}`);

export const useNotificationSettingsQuery = <
      TData = NotificationSettingsQuery,
      TError = unknown
    >(
      variables?: NotificationSettingsQueryVariables,
      options?: Omit<UseQueryOptions<NotificationSettingsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<NotificationSettingsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<NotificationSettingsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['NotificationSettings'] : ['NotificationSettings', variables],
    queryFn: fetchGql<NotificationSettingsQuery, NotificationSettingsQueryVariables>(NotificationSettingsDocument, variables),
    ...options
  }
    )};

useNotificationSettingsQuery.getKey = (variables?: NotificationSettingsQueryVariables) => variables === undefined ? ['NotificationSettings'] : ['NotificationSettings', variables];

useNotificationSettingsQuery.rootKey = 'NotificationSettings';

export const UpdateNotificationPreferenceDocument = new TypedDocumentString(`
    mutation UpdateNotificationPreference($input: UpdateNotificationPreferenceInput!) {
  updateNotificationPreference(input: $input) {
    __typename
    ... on NotificationPreference {
      type
      channel
      canBeDisabled
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useUpdateNotificationPreferenceMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateNotificationPreferenceMutation, TError, UpdateNotificationPreferenceMutationVariables, TContext>) => {
    
    return useMutation<UpdateNotificationPreferenceMutation, TError, UpdateNotificationPreferenceMutationVariables, TContext>(
      {
    mutationKey: ['UpdateNotificationPreference'],
    mutationFn: (variables?: UpdateNotificationPreferenceMutationVariables) => fetchGql<UpdateNotificationPreferenceMutation, UpdateNotificationPreferenceMutationVariables>(UpdateNotificationPreferenceDocument, variables)(),
    ...options
  }
    )};

export const RegisterPushSubscriptionDocument = new TypedDocumentString(`
    mutation RegisterPushSubscription($input: RegisterPushSubscriptionInput!) {
  registerPushSubscription(input: $input) {
    __typename
    ... on PushDevice {
      ...PushDeviceFields
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    fragment PushDeviceFields on PushDevice {
  id
  service
  device {
    browser
    browserVersion
    os
    osVersion
    type
    vendor
    model
    label
  }
  createdAt
  updatedAt
}`);

export const useRegisterPushSubscriptionMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RegisterPushSubscriptionMutation, TError, RegisterPushSubscriptionMutationVariables, TContext>) => {
    
    return useMutation<RegisterPushSubscriptionMutation, TError, RegisterPushSubscriptionMutationVariables, TContext>(
      {
    mutationKey: ['RegisterPushSubscription'],
    mutationFn: (variables?: RegisterPushSubscriptionMutationVariables) => fetchGql<RegisterPushSubscriptionMutation, RegisterPushSubscriptionMutationVariables>(RegisterPushSubscriptionDocument, variables)(),
    ...options
  }
    )};

export const SyncPushSubscriptionDocument = new TypedDocumentString(`
    mutation SyncPushSubscription($input: SyncPushSubscriptionInput!) {
  syncPushSubscription(input: $input) {
    __typename
    ... on PushDevice {
      ...PushDeviceFields
    }
  }
}
    fragment PushDeviceFields on PushDevice {
  id
  service
  device {
    browser
    browserVersion
    os
    osVersion
    type
    vendor
    model
    label
  }
  createdAt
  updatedAt
}`);

export const useSyncPushSubscriptionMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SyncPushSubscriptionMutation, TError, SyncPushSubscriptionMutationVariables, TContext>) => {
    
    return useMutation<SyncPushSubscriptionMutation, TError, SyncPushSubscriptionMutationVariables, TContext>(
      {
    mutationKey: ['SyncPushSubscription'],
    mutationFn: (variables?: SyncPushSubscriptionMutationVariables) => fetchGql<SyncPushSubscriptionMutation, SyncPushSubscriptionMutationVariables>(SyncPushSubscriptionDocument, variables)(),
    ...options
  }
    )};

export const UnregisterPushSubscriptionDocument = new TypedDocumentString(`
    mutation UnregisterPushSubscription($input: UnregisterPushSubscriptionInput!) {
  unregisterPushSubscription(input: $input) {
    __typename
  }
}
    `);

export const useUnregisterPushSubscriptionMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UnregisterPushSubscriptionMutation, TError, UnregisterPushSubscriptionMutationVariables, TContext>) => {
    
    return useMutation<UnregisterPushSubscriptionMutation, TError, UnregisterPushSubscriptionMutationVariables, TContext>(
      {
    mutationKey: ['UnregisterPushSubscription'],
    mutationFn: (variables?: UnregisterPushSubscriptionMutationVariables) => fetchGql<UnregisterPushSubscriptionMutation, UnregisterPushSubscriptionMutationVariables>(UnregisterPushSubscriptionDocument, variables)(),
    ...options
  }
    )};

export const RemovePushDeviceDocument = new TypedDocumentString(`
    mutation RemovePushDevice($input: RemovePushDeviceInput!) {
  removePushDevice(input: $input) {
    __typename
  }
}
    `);

export const useRemovePushDeviceMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RemovePushDeviceMutation, TError, RemovePushDeviceMutationVariables, TContext>) => {
    
    return useMutation<RemovePushDeviceMutation, TError, RemovePushDeviceMutationVariables, TContext>(
      {
    mutationKey: ['RemovePushDevice'],
    mutationFn: (variables?: RemovePushDeviceMutationVariables) => fetchGql<RemovePushDeviceMutation, RemovePushDeviceMutationVariables>(RemovePushDeviceDocument, variables)(),
    ...options
  }
    )};

export const SendTestPushNotificationDocument = new TypedDocumentString(`
    mutation SendTestPushNotification($input: SendTestPushNotificationInput!) {
  sendTestPushNotification(input: $input) {
    __typename
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useSendTestPushNotificationMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SendTestPushNotificationMutation, TError, SendTestPushNotificationMutationVariables, TContext>) => {
    
    return useMutation<SendTestPushNotificationMutation, TError, SendTestPushNotificationMutationVariables, TContext>(
      {
    mutationKey: ['SendTestPushNotification'],
    mutationFn: (variables?: SendTestPushNotificationMutationVariables) => fetchGql<SendTestPushNotificationMutation, SendTestPushNotificationMutationVariables>(SendTestPushNotificationDocument, variables)(),
    ...options
  }
    )};

export const GetSecretSantaForEventDocument = new TypedDocumentString(`
    query GetSecretSantaForEvent($eventId: EventId!) {
  secretSanta(eventId: $eventId) {
    __typename
    ...SecretSantaItem
  }
}
    fragment SecretSantaUserItem on SecretSantaUser {
  id
  attendeeId
  exclusions
  attendee {
    id
    status
    pendingEmail
    pendingName
    role
    user {
      id
      firstName
      lastName
      email
      pictureUrl
    }
  }
}
fragment SecretSantaItem on SecretSanta {
  id
  eventId
  description
  budget
  status
  shareToken
  createdAt
  updatedAt
  users {
    ...SecretSantaUserItem
  }
}`);

export const useGetSecretSantaForEventQuery = <
      TData = GetSecretSantaForEventQuery,
      TError = unknown
    >(
      variables: GetSecretSantaForEventQueryVariables,
      options?: Omit<UseQueryOptions<GetSecretSantaForEventQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<GetSecretSantaForEventQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<GetSecretSantaForEventQuery, TError, TData>(
      {
    queryKey: ['GetSecretSantaForEvent', variables],
    queryFn: fetchGql<GetSecretSantaForEventQuery, GetSecretSantaForEventQueryVariables>(GetSecretSantaForEventDocument, variables),
    ...options
  }
    )};

useGetSecretSantaForEventQuery.getKey = (variables: GetSecretSantaForEventQueryVariables) => ['GetSecretSantaForEvent', variables];

useGetSecretSantaForEventQuery.rootKey = 'GetSecretSantaForEvent';

export const GetMySecretSantaDrawDocument = new TypedDocumentString(`
    query GetMySecretSantaDraw($eventId: EventId!) {
  mySecretSantaDraw(eventId: $eventId) {
    __typename
    ... on MySecretSantaDraw {
      revealed
      attendee {
        id
        status
        pendingName
        role
        user {
          id
          firstName
          lastName
          pictureUrl
        }
      }
    }
  }
}
    `);

export const useGetMySecretSantaDrawQuery = <
      TData = GetMySecretSantaDrawQuery,
      TError = unknown
    >(
      variables: GetMySecretSantaDrawQueryVariables,
      options?: Omit<UseQueryOptions<GetMySecretSantaDrawQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<GetMySecretSantaDrawQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<GetMySecretSantaDrawQuery, TError, TData>(
      {
    queryKey: ['GetMySecretSantaDraw', variables],
    queryFn: fetchGql<GetMySecretSantaDrawQuery, GetMySecretSantaDrawQueryVariables>(GetMySecretSantaDrawDocument, variables),
    ...options
  }
    )};

useGetMySecretSantaDrawQuery.getKey = (variables: GetMySecretSantaDrawQueryVariables) => ['GetMySecretSantaDraw', variables];

useGetMySecretSantaDrawQuery.rootKey = 'GetMySecretSantaDraw';

export const RevealMySecretSantaDrawDocument = new TypedDocumentString(`
    mutation RevealMySecretSantaDraw($eventId: EventId!) {
  revealMySecretSantaDraw(eventId: $eventId) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useRevealMySecretSantaDrawMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RevealMySecretSantaDrawMutation, TError, RevealMySecretSantaDrawMutationVariables, TContext>) => {
    
    return useMutation<RevealMySecretSantaDrawMutation, TError, RevealMySecretSantaDrawMutationVariables, TContext>(
      {
    mutationKey: ['RevealMySecretSantaDraw'],
    mutationFn: (variables?: RevealMySecretSantaDrawMutationVariables) => fetchGql<RevealMySecretSantaDrawMutation, RevealMySecretSantaDrawMutationVariables>(RevealMySecretSantaDrawDocument, variables)(),
    ...options
  }
    )};

export const CreateSecretSantaDocument = new TypedDocumentString(`
    mutation CreateSecretSanta($input: CreateSecretSantaInput!) {
  createSecretSanta(input: $input) {
    __typename
    ...SecretSantaItem
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    fragment SecretSantaUserItem on SecretSantaUser {
  id
  attendeeId
  exclusions
  attendee {
    id
    status
    pendingEmail
    pendingName
    role
    user {
      id
      firstName
      lastName
      email
      pictureUrl
    }
  }
}
fragment SecretSantaItem on SecretSanta {
  id
  eventId
  description
  budget
  status
  shareToken
  createdAt
  updatedAt
  users {
    ...SecretSantaUserItem
  }
}`);

export const useCreateSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CreateSecretSantaMutation, TError, CreateSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<CreateSecretSantaMutation, TError, CreateSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['CreateSecretSanta'],
    mutationFn: (variables?: CreateSecretSantaMutationVariables) => fetchGql<CreateSecretSantaMutation, CreateSecretSantaMutationVariables>(CreateSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const UpdateSecretSantaDocument = new TypedDocumentString(`
    mutation UpdateSecretSanta($id: SecretSantaId!, $input: UpdateSecretSantaInput!) {
  updateSecretSanta(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useUpdateSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateSecretSantaMutation, TError, UpdateSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<UpdateSecretSantaMutation, TError, UpdateSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['UpdateSecretSanta'],
    mutationFn: (variables?: UpdateSecretSantaMutationVariables) => fetchGql<UpdateSecretSantaMutation, UpdateSecretSantaMutationVariables>(UpdateSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const DeleteSecretSantaDocument = new TypedDocumentString(`
    mutation DeleteSecretSanta($id: SecretSantaId!) {
  deleteSecretSanta(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useDeleteSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<DeleteSecretSantaMutation, TError, DeleteSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<DeleteSecretSantaMutation, TError, DeleteSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['DeleteSecretSanta'],
    mutationFn: (variables?: DeleteSecretSantaMutationVariables) => fetchGql<DeleteSecretSantaMutation, DeleteSecretSantaMutationVariables>(DeleteSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const StartSecretSantaDocument = new TypedDocumentString(`
    mutation StartSecretSanta($id: SecretSantaId!) {
  startSecretSanta(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useStartSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<StartSecretSantaMutation, TError, StartSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<StartSecretSantaMutation, TError, StartSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['StartSecretSanta'],
    mutationFn: (variables?: StartSecretSantaMutationVariables) => fetchGql<StartSecretSantaMutation, StartSecretSantaMutationVariables>(StartSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const CancelSecretSantaDocument = new TypedDocumentString(`
    mutation CancelSecretSanta($id: SecretSantaId!) {
  cancelSecretSanta(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useCancelSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CancelSecretSantaMutation, TError, CancelSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<CancelSecretSantaMutation, TError, CancelSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['CancelSecretSanta'],
    mutationFn: (variables?: CancelSecretSantaMutationVariables) => fetchGql<CancelSecretSantaMutation, CancelSecretSantaMutationVariables>(CancelSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const AddSecretSantaUsersDocument = new TypedDocumentString(`
    mutation AddSecretSantaUsers($id: SecretSantaId!, $input: AddSecretSantaUsersInput!) {
  addSecretSantaUsers(id: $id, input: $input) {
    __typename
    ... on AddSecretSantaUsersOutput {
      users {
        ...SecretSantaUserItem
      }
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    fragment SecretSantaUserItem on SecretSantaUser {
  id
  attendeeId
  exclusions
  attendee {
    id
    status
    pendingEmail
    pendingName
    role
    user {
      id
      firstName
      lastName
      email
      pictureUrl
    }
  }
}`);

export const useAddSecretSantaUsersMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AddSecretSantaUsersMutation, TError, AddSecretSantaUsersMutationVariables, TContext>) => {
    
    return useMutation<AddSecretSantaUsersMutation, TError, AddSecretSantaUsersMutationVariables, TContext>(
      {
    mutationKey: ['AddSecretSantaUsers'],
    mutationFn: (variables?: AddSecretSantaUsersMutationVariables) => fetchGql<AddSecretSantaUsersMutation, AddSecretSantaUsersMutationVariables>(AddSecretSantaUsersDocument, variables)(),
    ...options
  }
    )};

export const UpdateSecretSantaUserDocument = new TypedDocumentString(`
    mutation UpdateSecretSantaUser($id: SecretSantaId!, $secretSantaUserId: SecretSantaUserId!, $input: UpdateSecretSantaUserInput!) {
  updateSecretSantaUser(
    id: $id
    secretSantaUserId: $secretSantaUserId
    input: $input
  ) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useUpdateSecretSantaUserMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateSecretSantaUserMutation, TError, UpdateSecretSantaUserMutationVariables, TContext>) => {
    
    return useMutation<UpdateSecretSantaUserMutation, TError, UpdateSecretSantaUserMutationVariables, TContext>(
      {
    mutationKey: ['UpdateSecretSantaUser'],
    mutationFn: (variables?: UpdateSecretSantaUserMutationVariables) => fetchGql<UpdateSecretSantaUserMutation, UpdateSecretSantaUserMutationVariables>(UpdateSecretSantaUserDocument, variables)(),
    ...options
  }
    )};

export const DeleteSecretSantaUserDocument = new TypedDocumentString(`
    mutation DeleteSecretSantaUser($id: SecretSantaId!, $secretSantaUserId: SecretSantaUserId!) {
  deleteSecretSantaUser(id: $id, secretSantaUserId: $secretSantaUserId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useDeleteSecretSantaUserMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<DeleteSecretSantaUserMutation, TError, DeleteSecretSantaUserMutationVariables, TContext>) => {
    
    return useMutation<DeleteSecretSantaUserMutation, TError, DeleteSecretSantaUserMutationVariables, TContext>(
      {
    mutationKey: ['DeleteSecretSantaUser'],
    mutationFn: (variables?: DeleteSecretSantaUserMutationVariables) => fetchGql<DeleteSecretSantaUserMutation, DeleteSecretSantaUserMutationVariables>(DeleteSecretSantaUserDocument, variables)(),
    ...options
  }
    )};

export const SecretSantaListPageDocument = new TypedDocumentString(`
    query SecretSantaListPage($filters: PaginationFilters!) {
  mySecretSantas(filters: $filters) {
    __typename
    ... on GetSecretSantasPagedResponse {
      data {
        id
        status
        budget
        description
        users {
          id
        }
        event {
          id
          title
          icon
          eventDate
          kind
        }
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
    }
  }
}
    `);

export const useSecretSantaListPageQuery = <
      TData = SecretSantaListPageQuery,
      TError = unknown
    >(
      variables: SecretSantaListPageQueryVariables,
      options?: Omit<UseQueryOptions<SecretSantaListPageQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<SecretSantaListPageQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<SecretSantaListPageQuery, TError, TData>(
      {
    queryKey: ['SecretSantaListPage', variables],
    queryFn: fetchGql<SecretSantaListPageQuery, SecretSantaListPageQueryVariables>(SecretSantaListPageDocument, variables),
    ...options
  }
    )};

useSecretSantaListPageQuery.getKey = (variables: SecretSantaListPageQueryVariables) => ['SecretSantaListPage', variables];

useSecretSantaListPageQuery.rootKey = 'SecretSantaListPage';

export const StandaloneSecretSantaPageDocument = new TypedDocumentString(`
    query StandaloneSecretSantaPage($eventId: EventId!) {
  event(id: $eventId) {
    __typename
    ... on Event {
      id
      title
      description
      icon
      eventDate
      kind
      attendees {
        id
        role
        user {
          id
          firstName
        }
      }
      wishlists {
        id
        title
        logoUrl
        mode
        items {
          id
        }
        owner {
          id
          firstName
          lastName
          pictureUrl
        }
      }
    }
    ... on NotFoundRejection {
      message
    }
  }
  secretSanta(eventId: $eventId) {
    __typename
    ...SecretSantaItem
  }
}
    fragment SecretSantaUserItem on SecretSantaUser {
  id
  attendeeId
  exclusions
  attendee {
    id
    status
    pendingEmail
    pendingName
    role
    user {
      id
      firstName
      lastName
      email
      pictureUrl
    }
  }
}
fragment SecretSantaItem on SecretSanta {
  id
  eventId
  description
  budget
  status
  shareToken
  createdAt
  updatedAt
  users {
    ...SecretSantaUserItem
  }
}`);

export const useStandaloneSecretSantaPageQuery = <
      TData = StandaloneSecretSantaPageQuery,
      TError = unknown
    >(
      variables: StandaloneSecretSantaPageQueryVariables,
      options?: Omit<UseQueryOptions<StandaloneSecretSantaPageQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<StandaloneSecretSantaPageQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<StandaloneSecretSantaPageQuery, TError, TData>(
      {
    queryKey: ['StandaloneSecretSantaPage', variables],
    queryFn: fetchGql<StandaloneSecretSantaPageQuery, StandaloneSecretSantaPageQueryVariables>(StandaloneSecretSantaPageDocument, variables),
    ...options
  }
    )};

useStandaloneSecretSantaPageQuery.getKey = (variables: StandaloneSecretSantaPageQueryVariables) => ['StandaloneSecretSantaPage', variables];

useStandaloneSecretSantaPageQuery.rootKey = 'StandaloneSecretSantaPage';

export const SecretSantaInvitationDocument = new TypedDocumentString(`
    query SecretSantaInvitation($token: String!) {
  secretSantaInvitation(token: $token) {
    __typename
    ... on SecretSantaInvitation {
      title
      description
      budget
      eventDate
      organizerFirstName
      participantsCount
      canJoin
    }
  }
}
    `);

export const useSecretSantaInvitationQuery = <
      TData = SecretSantaInvitationQuery,
      TError = unknown
    >(
      variables: SecretSantaInvitationQueryVariables,
      options?: Omit<UseQueryOptions<SecretSantaInvitationQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<SecretSantaInvitationQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<SecretSantaInvitationQuery, TError, TData>(
      {
    queryKey: ['SecretSantaInvitation', variables],
    queryFn: fetchGql<SecretSantaInvitationQuery, SecretSantaInvitationQueryVariables>(SecretSantaInvitationDocument, variables),
    ...options
  }
    )};

useSecretSantaInvitationQuery.getKey = (variables: SecretSantaInvitationQueryVariables) => ['SecretSantaInvitation', variables];

useSecretSantaInvitationQuery.rootKey = 'SecretSantaInvitation';

export const SecretSantaGuestDrawDocument = new TypedDocumentString(`
    query SecretSantaGuestDraw($token: String!) {
  secretSantaGuestDraw(token: $token) {
    __typename
    ... on SecretSantaGuestDraw {
      title
      description
      budget
      eventDate
      participantName
      drawnName
    }
  }
}
    `);

export const useSecretSantaGuestDrawQuery = <
      TData = SecretSantaGuestDrawQuery,
      TError = unknown
    >(
      variables: SecretSantaGuestDrawQueryVariables,
      options?: Omit<UseQueryOptions<SecretSantaGuestDrawQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<SecretSantaGuestDrawQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<SecretSantaGuestDrawQuery, TError, TData>(
      {
    queryKey: ['SecretSantaGuestDraw', variables],
    queryFn: fetchGql<SecretSantaGuestDrawQuery, SecretSantaGuestDrawQueryVariables>(SecretSantaGuestDrawDocument, variables),
    ...options
  }
    )};

useSecretSantaGuestDrawQuery.getKey = (variables: SecretSantaGuestDrawQueryVariables) => ['SecretSantaGuestDraw', variables];

useSecretSantaGuestDrawQuery.rootKey = 'SecretSantaGuestDraw';

export const CreateStandaloneSecretSantaDocument = new TypedDocumentString(`
    mutation CreateStandaloneSecretSanta($input: CreateStandaloneSecretSantaInput!) {
  createStandaloneSecretSanta(input: $input) {
    __typename
    ... on SecretSanta {
      id
      eventId
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useCreateStandaloneSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CreateStandaloneSecretSantaMutation, TError, CreateStandaloneSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<CreateStandaloneSecretSantaMutation, TError, CreateStandaloneSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['CreateStandaloneSecretSanta'],
    mutationFn: (variables?: CreateStandaloneSecretSantaMutationVariables) => fetchGql<CreateStandaloneSecretSantaMutation, CreateStandaloneSecretSantaMutationVariables>(CreateStandaloneSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const InviteSecretSantaParticipantsDocument = new TypedDocumentString(`
    mutation InviteSecretSantaParticipants($id: SecretSantaId!, $participants: [SecretSantaParticipantInput!]!) {
  inviteSecretSantaParticipants(id: $id, participants: $participants) {
    __typename
    ... on AddSecretSantaUsersOutput {
      users {
        id
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useInviteSecretSantaParticipantsMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<InviteSecretSantaParticipantsMutation, TError, InviteSecretSantaParticipantsMutationVariables, TContext>) => {
    
    return useMutation<InviteSecretSantaParticipantsMutation, TError, InviteSecretSantaParticipantsMutationVariables, TContext>(
      {
    mutationKey: ['InviteSecretSantaParticipants'],
    mutationFn: (variables?: InviteSecretSantaParticipantsMutationVariables) => fetchGql<InviteSecretSantaParticipantsMutation, InviteSecretSantaParticipantsMutationVariables>(InviteSecretSantaParticipantsDocument, variables)(),
    ...options
  }
    )};

export const SetSecretSantaJoinLinkDocument = new TypedDocumentString(`
    mutation SetSecretSantaJoinLink($id: SecretSantaId!, $isOpen: Boolean!) {
  setSecretSantaJoinLink(id: $id, isOpen: $isOpen) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useSetSecretSantaJoinLinkMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SetSecretSantaJoinLinkMutation, TError, SetSecretSantaJoinLinkMutationVariables, TContext>) => {
    
    return useMutation<SetSecretSantaJoinLinkMutation, TError, SetSecretSantaJoinLinkMutationVariables, TContext>(
      {
    mutationKey: ['SetSecretSantaJoinLink'],
    mutationFn: (variables?: SetSecretSantaJoinLinkMutationVariables) => fetchGql<SetSecretSantaJoinLinkMutation, SetSecretSantaJoinLinkMutationVariables>(SetSecretSantaJoinLinkDocument, variables)(),
    ...options
  }
    )};

export const OpenMySecretSantaWishlistDocument = new TypedDocumentString(`
    mutation OpenMySecretSantaWishlist($eventId: EventId!) {
  openMySecretSantaWishlist(eventId: $eventId) {
    __typename
    ... on Wishlist {
      id
    }
  }
}
    `);

export const useOpenMySecretSantaWishlistMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<OpenMySecretSantaWishlistMutation, TError, OpenMySecretSantaWishlistMutationVariables, TContext>) => {
    
    return useMutation<OpenMySecretSantaWishlistMutation, TError, OpenMySecretSantaWishlistMutationVariables, TContext>(
      {
    mutationKey: ['OpenMySecretSantaWishlist'],
    mutationFn: (variables?: OpenMySecretSantaWishlistMutationVariables) => fetchGql<OpenMySecretSantaWishlistMutation, OpenMySecretSantaWishlistMutationVariables>(OpenMySecretSantaWishlistDocument, variables)(),
    ...options
  }
    )};

export const JoinSecretSantaDocument = new TypedDocumentString(`
    mutation JoinSecretSanta($token: String!) {
  joinSecretSanta(token: $token) {
    __typename
    ... on JoinSecretSantaOutput {
      eventId
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useJoinSecretSantaMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<JoinSecretSantaMutation, TError, JoinSecretSantaMutationVariables, TContext>) => {
    
    return useMutation<JoinSecretSantaMutation, TError, JoinSecretSantaMutationVariables, TContext>(
      {
    mutationKey: ['JoinSecretSanta'],
    mutationFn: (variables?: JoinSecretSantaMutationVariables) => fetchGql<JoinSecretSantaMutation, JoinSecretSantaMutationVariables>(JoinSecretSantaDocument, variables)(),
    ...options
  }
    )};

export const GuestInvitationsDocument = new TypedDocumentString(`
    query GuestInvitations($token: String!) {
  guestInvitations(token: $token) {
    __typename
    ... on GuestInvitations {
      invitations {
        eventTitle
        eventDate
        hasRunningDraw
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useGuestInvitationsQuery = <
      TData = GuestInvitationsQuery,
      TError = unknown
    >(
      variables: GuestInvitationsQueryVariables,
      options?: Omit<UseQueryOptions<GuestInvitationsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<GuestInvitationsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<GuestInvitationsQuery, TError, TData>(
      {
    queryKey: ['GuestInvitations', variables],
    queryFn: fetchGql<GuestInvitationsQuery, GuestInvitationsQueryVariables>(GuestInvitationsDocument, variables),
    ...options
  }
    )};

useGuestInvitationsQuery.getKey = (variables: GuestInvitationsQueryVariables) => ['GuestInvitations', variables];

useGuestInvitationsQuery.rootKey = 'GuestInvitations';

export const EraseGuestDocument = new TypedDocumentString(`
    mutation EraseGuest($token: String!) {
  eraseGuest(token: $token) {
    __typename
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useEraseGuestMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<EraseGuestMutation, TError, EraseGuestMutationVariables, TContext>) => {
    
    return useMutation<EraseGuestMutation, TError, EraseGuestMutationVariables, TContext>(
      {
    mutationKey: ['EraseGuest'],
    mutationFn: (variables?: EraseGuestMutationVariables) => fetchGql<EraseGuestMutation, EraseGuestMutationVariables>(EraseGuestDocument, variables)(),
    ...options
  }
    )};

export const TurnOffNotificationDocument = new TypedDocumentString(`
    mutation TurnOffNotification($input: TurnOffNotificationInput!) {
  turnOffNotification(input: $input) {
    __typename
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useTurnOffNotificationMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<TurnOffNotificationMutation, TError, TurnOffNotificationMutationVariables, TContext>) => {
    
    return useMutation<TurnOffNotificationMutation, TError, TurnOffNotificationMutationVariables, TContext>(
      {
    mutationKey: ['TurnOffNotification'],
    mutationFn: (variables?: TurnOffNotificationMutationVariables) => fetchGql<TurnOffNotificationMutation, TurnOffNotificationMutationVariables>(TurnOffNotificationDocument, variables)(),
    ...options
  }
    )};

export const AdminUserMergePreviewDocument = new TypedDocumentString(`
    query AdminUserMergePreview($sourceUserId: UserId!, $targetUserId: UserId!) {
  adminUserMergePreview(sourceUserId: $sourceUserId, targetUserId: $targetUserId) {
    __typename
    ... on AdminUserMergePreview {
      source {
        ...AdminUserMergeCandidateFields
      }
      target {
        ...AdminUserMergeCandidateFields
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on UnauthorizedRejection {
      message
    }
    ... on NotFoundRejection {
      message
    }
  }
}
    fragment AdminUserMergeCandidateFields on AdminUserMergeCandidate {
  user {
    id
    firstName
    lastName
    email
    birthday
    pictureUrl
    isEnabled
    authorities
    createdAt
    accounts {
      id
      provider
      email
      pictureUrl
    }
  }
  events {
    id
    title
    icon
    eventDate
    role
    inSecretSanta
  }
  wishlists {
    id
    title
    logoUrl
    isCoOwner
    eventIds
    itemCount
  }
  reservedItemCount
}`);

export const useAdminUserMergePreviewQuery = <
      TData = AdminUserMergePreviewQuery,
      TError = unknown
    >(
      variables: AdminUserMergePreviewQueryVariables,
      options?: Omit<UseQueryOptions<AdminUserMergePreviewQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminUserMergePreviewQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminUserMergePreviewQuery, TError, TData>(
      {
    queryKey: ['AdminUserMergePreview', variables],
    queryFn: fetchGql<AdminUserMergePreviewQuery, AdminUserMergePreviewQueryVariables>(AdminUserMergePreviewDocument, variables),
    ...options
  }
    )};

useAdminUserMergePreviewQuery.getKey = (variables: AdminUserMergePreviewQueryVariables) => ['AdminUserMergePreview', variables];

useAdminUserMergePreviewQuery.rootKey = 'AdminUserMergePreview';

export const AdminMergeUsersDocument = new TypedDocumentString(`
    mutation AdminMergeUsers($input: AdminMergeUsersInput!) {
  adminMergeUsers(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
    ... on UnauthorizedRejection {
      message
    }
    ... on NotFoundRejection {
      message
    }
  }
}
    `);

export const useAdminMergeUsersMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminMergeUsersMutation, TError, AdminMergeUsersMutationVariables, TContext>) => {
    
    return useMutation<AdminMergeUsersMutation, TError, AdminMergeUsersMutationVariables, TContext>(
      {
    mutationKey: ['AdminMergeUsers'],
    mutationFn: (variables?: AdminMergeUsersMutationVariables) => fetchGql<AdminMergeUsersMutation, AdminMergeUsersMutationVariables>(AdminMergeUsersDocument, variables)(),
    ...options
  }
    )};

export const AdminUsersListDocument = new TypedDocumentString(`
    query AdminUsersList($input: AdminGetAllUsersPaginationFilters) {
  adminUsers(input: $input) {
    __typename
    ... on AdminGetAllUsers {
      data {
        id
        firstName
        lastName
        email
        emailVerifiedAt
        pictureUrl
        isEnabled
        createdAt
        sessions {
          lastUsedAt
        }
        pushDevices {
          id
        }
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
    }
  }
}
    `);

export const useAdminUsersListQuery = <
      TData = AdminUsersListQuery,
      TError = unknown
    >(
      variables?: AdminUsersListQueryVariables,
      options?: Omit<UseQueryOptions<AdminUsersListQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminUsersListQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminUsersListQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminUsersList'] : ['AdminUsersList', variables],
    queryFn: fetchGql<AdminUsersListQuery, AdminUsersListQueryVariables>(AdminUsersListDocument, variables),
    ...options
  }
    )};

useAdminUsersListQuery.getKey = (variables?: AdminUsersListQueryVariables) => variables === undefined ? ['AdminUsersList'] : ['AdminUsersList', variables];

useAdminUsersListQuery.rootKey = 'AdminUsersList';

export const AdminUserDetailDocument = new TypedDocumentString(`
    query AdminUserDetail($userId: UserId!) {
  adminUser(userId: $userId) {
    __typename
    ... on UserFull {
      id
      firstName
      lastName
      email
      emailVerifiedAt
      birthday
      signupSource
      signupSourceDetail
      pictureUrl
      isEnabled
      authorities
      createdAt
      accounts {
        id
        provider
        email
        pictureUrl
        createdAt
      }
      sessions {
        id
        ip
        device {
          browser
          browserVersion
          os
          osVersion
          type
          label
        }
        createdAt
        lastUsedAt
        expiresAt
        current
      }
      pushDevices {
        ...PushDeviceFields
      }
      notificationPreferences {
        type
        channel
        canBeDisabled
      }
    }
  }
}
    fragment PushDeviceFields on PushDevice {
  id
  service
  device {
    browser
    browserVersion
    os
    osVersion
    type
    vendor
    model
    label
  }
  createdAt
  updatedAt
}`);

export const useAdminUserDetailQuery = <
      TData = AdminUserDetailQuery,
      TError = unknown
    >(
      variables: AdminUserDetailQueryVariables,
      options?: Omit<UseQueryOptions<AdminUserDetailQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminUserDetailQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminUserDetailQuery, TError, TData>(
      {
    queryKey: ['AdminUserDetail', variables],
    queryFn: fetchGql<AdminUserDetailQuery, AdminUserDetailQueryVariables>(AdminUserDetailDocument, variables),
    ...options
  }
    )};

useAdminUserDetailQuery.getKey = (variables: AdminUserDetailQueryVariables) => ['AdminUserDetail', variables];

useAdminUserDetailQuery.rootKey = 'AdminUserDetail';

export const AdminUpdateUserProfileDocument = new TypedDocumentString(`
    mutation AdminUpdateUserProfile($userId: UserId!, $input: AdminUpdateUserProfileInput!) {
  adminUpdateUserProfile(userId: $userId, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAdminUpdateUserProfileMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminUpdateUserProfileMutation, TError, AdminUpdateUserProfileMutationVariables, TContext>) => {
    
    return useMutation<AdminUpdateUserProfileMutation, TError, AdminUpdateUserProfileMutationVariables, TContext>(
      {
    mutationKey: ['AdminUpdateUserProfile'],
    mutationFn: (variables?: AdminUpdateUserProfileMutationVariables) => fetchGql<AdminUpdateUserProfileMutation, AdminUpdateUserProfileMutationVariables>(AdminUpdateUserProfileDocument, variables)(),
    ...options
  }
    )};

export const AdminDeleteUserDocument = new TypedDocumentString(`
    mutation AdminDeleteUser($userId: UserId!) {
  adminDeleteUser(userId: $userId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAdminDeleteUserMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminDeleteUserMutation, TError, AdminDeleteUserMutationVariables, TContext>) => {
    
    return useMutation<AdminDeleteUserMutation, TError, AdminDeleteUserMutationVariables, TContext>(
      {
    mutationKey: ['AdminDeleteUser'],
    mutationFn: (variables?: AdminDeleteUserMutationVariables) => fetchGql<AdminDeleteUserMutation, AdminDeleteUserMutationVariables>(AdminDeleteUserDocument, variables)(),
    ...options
  }
    )};

export const AdminRemoveUserPictureDocument = new TypedDocumentString(`
    mutation AdminRemoveUserPicture($userId: UserId!) {
  adminRemoveUserPicture(userId: $userId) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAdminRemoveUserPictureMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminRemoveUserPictureMutation, TError, AdminRemoveUserPictureMutationVariables, TContext>) => {
    
    return useMutation<AdminRemoveUserPictureMutation, TError, AdminRemoveUserPictureMutationVariables, TContext>(
      {
    mutationKey: ['AdminRemoveUserPicture'],
    mutationFn: (variables?: AdminRemoveUserPictureMutationVariables) => fetchGql<AdminRemoveUserPictureMutation, AdminRemoveUserPictureMutationVariables>(AdminRemoveUserPictureDocument, variables)(),
    ...options
  }
    )};

export const AdminRevokeUserSessionDocument = new TypedDocumentString(`
    mutation AdminRevokeUserSession($userId: UserId!, $sessionId: UserSessionId!) {
  adminRevokeUserSession(userId: $userId, sessionId: $sessionId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on NotFoundRejection {
      message
    }
  }
}
    `);

export const useAdminRevokeUserSessionMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminRevokeUserSessionMutation, TError, AdminRevokeUserSessionMutationVariables, TContext>) => {
    
    return useMutation<AdminRevokeUserSessionMutation, TError, AdminRevokeUserSessionMutationVariables, TContext>(
      {
    mutationKey: ['AdminRevokeUserSession'],
    mutationFn: (variables?: AdminRevokeUserSessionMutationVariables) => fetchGql<AdminRevokeUserSessionMutation, AdminRevokeUserSessionMutationVariables>(AdminRevokeUserSessionDocument, variables)(),
    ...options
  }
    )};

export const AdminUsersStatsDocument = new TypedDocumentString(`
    query AdminUsersStats {
  adminUsersStats {
    __typename
    ... on AdminUsersStats {
      totalCount
      enabledCount
      adminCount
    }
  }
}
    `);

export const useAdminUsersStatsQuery = <
      TData = AdminUsersStatsQuery,
      TError = unknown
    >(
      variables?: AdminUsersStatsQueryVariables,
      options?: Omit<UseQueryOptions<AdminUsersStatsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminUsersStatsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminUsersStatsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminUsersStats'] : ['AdminUsersStats', variables],
    queryFn: fetchGql<AdminUsersStatsQuery, AdminUsersStatsQueryVariables>(AdminUsersStatsDocument, variables),
    ...options
  }
    )};

useAdminUsersStatsQuery.getKey = (variables?: AdminUsersStatsQueryVariables) => variables === undefined ? ['AdminUsersStats'] : ['AdminUsersStats', variables];

useAdminUsersStatsQuery.rootKey = 'AdminUsersStats';

export const AdminRevokeAllUserSessionsDocument = new TypedDocumentString(`
    mutation AdminRevokeAllUserSessions($userId: UserId!) {
  adminRevokeAllUserSessions(userId: $userId) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAdminRevokeAllUserSessionsMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminRevokeAllUserSessionsMutation, TError, AdminRevokeAllUserSessionsMutationVariables, TContext>) => {
    
    return useMutation<AdminRevokeAllUserSessionsMutation, TError, AdminRevokeAllUserSessionsMutationVariables, TContext>(
      {
    mutationKey: ['AdminRevokeAllUserSessions'],
    mutationFn: (variables?: AdminRevokeAllUserSessionsMutationVariables) => fetchGql<AdminRevokeAllUserSessionsMutation, AdminRevokeAllUserSessionsMutationVariables>(AdminRevokeAllUserSessionsDocument, variables)(),
    ...options
  }
    )};

export const AdminSetUserAdminDocument = new TypedDocumentString(`
    mutation AdminSetUserAdmin($userId: UserId!, $isAdmin: Boolean!) {
  adminSetUserAdmin(userId: $userId, isAdmin: $isAdmin) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on UnauthorizedRejection {
      message
    }
    ... on ForbiddenRejection {
      message
    }
    ... on NotFoundRejection {
      message
    }
  }
}
    `);

export const useAdminSetUserAdminMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminSetUserAdminMutation, TError, AdminSetUserAdminMutationVariables, TContext>) => {
    
    return useMutation<AdminSetUserAdminMutation, TError, AdminSetUserAdminMutationVariables, TContext>(
      {
    mutationKey: ['AdminSetUserAdmin'],
    mutationFn: (variables?: AdminSetUserAdminMutationVariables) => fetchGql<AdminSetUserAdminMutation, AdminSetUserAdminMutationVariables>(AdminSetUserAdminDocument, variables)(),
    ...options
  }
    )};

export const AdminUserPickerDocument = new TypedDocumentString(`
    query AdminUserPicker($input: AdminGetAllUsersPaginationFilters) {
  adminUsers(input: $input) {
    __typename
    ... on AdminGetAllUsers {
      data {
        id
        firstName
        lastName
        email
        pictureUrl
      }
    }
  }
}
    `);

export const useAdminUserPickerQuery = <
      TData = AdminUserPickerQuery,
      TError = unknown
    >(
      variables?: AdminUserPickerQueryVariables,
      options?: Omit<UseQueryOptions<AdminUserPickerQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminUserPickerQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminUserPickerQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['AdminUserPicker'] : ['AdminUserPicker', variables],
    queryFn: fetchGql<AdminUserPickerQuery, AdminUserPickerQueryVariables>(AdminUserPickerDocument, variables),
    ...options
  }
    )};

useAdminUserPickerQuery.getKey = (variables?: AdminUserPickerQueryVariables) => variables === undefined ? ['AdminUserPicker'] : ['AdminUserPicker', variables];

useAdminUserPickerQuery.rootKey = 'AdminUserPicker';

export const UserProfileCurrentUserDocument = new TypedDocumentString(`
    query UserProfileCurrentUser {
  currentUser {
    __typename
    ... on CurrentUser {
      id
      email
      isEmailVerified
      firstName
      lastName
      birthday
      signupSource
      signupSourceDetail
      pictureUrl
      createdAt
      hasPassword
      accounts {
        id
        provider
        email
        pictureUrl
        createdAt
        updatedAt
      }
      sessions {
        id
        ip
        device {
          browser
          browserVersion
          os
          osVersion
          type
          label
        }
        createdAt
        lastUsedAt
        expiresAt
        current
      }
    }
  }
}
    `);

export const useUserProfileCurrentUserQuery = <
      TData = UserProfileCurrentUserQuery,
      TError = unknown
    >(
      variables?: UserProfileCurrentUserQueryVariables,
      options?: Omit<UseQueryOptions<UserProfileCurrentUserQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<UserProfileCurrentUserQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<UserProfileCurrentUserQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['UserProfileCurrentUser'] : ['UserProfileCurrentUser', variables],
    queryFn: fetchGql<UserProfileCurrentUserQuery, UserProfileCurrentUserQueryVariables>(UserProfileCurrentUserDocument, variables),
    ...options
  }
    )};

useUserProfileCurrentUserQuery.getKey = (variables?: UserProfileCurrentUserQueryVariables) => variables === undefined ? ['UserProfileCurrentUser'] : ['UserProfileCurrentUser', variables];

useUserProfileCurrentUserQuery.rootKey = 'UserProfileCurrentUser';

export const UserPendingEmailChangeDocument = new TypedDocumentString(`
    query UserPendingEmailChange {
  pendingEmailChange {
    __typename
    ... on PendingEmailChange {
      newEmail
      expiredAt
    }
  }
}
    `);

export const useUserPendingEmailChangeQuery = <
      TData = UserPendingEmailChangeQuery,
      TError = unknown
    >(
      variables?: UserPendingEmailChangeQueryVariables,
      options?: Omit<UseQueryOptions<UserPendingEmailChangeQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<UserPendingEmailChangeQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<UserPendingEmailChangeQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['UserPendingEmailChange'] : ['UserPendingEmailChange', variables],
    queryFn: fetchGql<UserPendingEmailChangeQuery, UserPendingEmailChangeQueryVariables>(UserPendingEmailChangeDocument, variables),
    ...options
  }
    )};

useUserPendingEmailChangeQuery.getKey = (variables?: UserPendingEmailChangeQueryVariables) => variables === undefined ? ['UserPendingEmailChange'] : ['UserPendingEmailChange', variables];

useUserPendingEmailChangeQuery.rootKey = 'UserPendingEmailChange';

export const SearchUsersSelectDocument = new TypedDocumentString(`
    query SearchUsersSelect($keyword: String!) {
  searchUsers(keyword: $keyword) {
    __typename
    ... on SearchUsersOutput {
      users {
        id
        firstName
        lastName
        email
        pictureUrl
      }
    }
  }
}
    `);

export const useSearchUsersSelectQuery = <
      TData = SearchUsersSelectQuery,
      TError = unknown
    >(
      variables: SearchUsersSelectQueryVariables,
      options?: Omit<UseQueryOptions<SearchUsersSelectQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<SearchUsersSelectQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<SearchUsersSelectQuery, TError, TData>(
      {
    queryKey: ['SearchUsersSelect', variables],
    queryFn: fetchGql<SearchUsersSelectQuery, SearchUsersSelectQueryVariables>(SearchUsersSelectDocument, variables),
    ...options
  }
    )};

useSearchUsersSelectQuery.getKey = (variables: SearchUsersSelectQueryVariables) => ['SearchUsersSelect', variables];

useSearchUsersSelectQuery.rootKey = 'SearchUsersSelect';

export const UserByEmailDocument = new TypedDocumentString(`
    query UserByEmail($email: String!) {
  userByEmail(email: $email) {
    __typename
    ... on UserByEmailOutput {
      user {
        id
        firstName
        lastName
        pictureUrl
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useUserByEmailQuery = <
      TData = UserByEmailQuery,
      TError = unknown
    >(
      variables: UserByEmailQueryVariables,
      options?: Omit<UseQueryOptions<UserByEmailQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<UserByEmailQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<UserByEmailQuery, TError, TData>(
      {
    queryKey: ['UserByEmail', variables],
    queryFn: fetchGql<UserByEmailQuery, UserByEmailQueryVariables>(UserByEmailDocument, variables),
    ...options
  }
    )};

useUserByEmailQuery.getKey = (variables: UserByEmailQueryVariables) => ['UserByEmail', variables];

useUserByEmailQuery.rootKey = 'UserByEmail';

export const UserClosestFriendsDocument = new TypedDocumentString(`
    query UserClosestFriends($limit: Int) {
  closestFriends(limit: $limit) {
    __typename
    ... on ClosestFriendsOutput {
      users {
        id
        firstName
        lastName
        email
        pictureUrl
      }
    }
  }
}
    `);

export const useUserClosestFriendsQuery = <
      TData = UserClosestFriendsQuery,
      TError = unknown
    >(
      variables?: UserClosestFriendsQueryVariables,
      options?: Omit<UseQueryOptions<UserClosestFriendsQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<UserClosestFriendsQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<UserClosestFriendsQuery, TError, TData>(
      {
    queryKey: variables === undefined ? ['UserClosestFriends'] : ['UserClosestFriends', variables],
    queryFn: fetchGql<UserClosestFriendsQuery, UserClosestFriendsQueryVariables>(UserClosestFriendsDocument, variables),
    ...options
  }
    )};

useUserClosestFriendsQuery.getKey = (variables?: UserClosestFriendsQueryVariables) => variables === undefined ? ['UserClosestFriends'] : ['UserClosestFriends', variables];

useUserClosestFriendsQuery.rootKey = 'UserClosestFriends';

export const SetSignupSourceDocument = new TypedDocumentString(`
    mutation SetSignupSource($input: SetSignupSourceInput!) {
  setSignupSource(input: $input) {
    __typename
    ... on CurrentUser {
      id
      signupSource
      signupSourceDetail
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useSetSignupSourceMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SetSignupSourceMutation, TError, SetSignupSourceMutationVariables, TContext>) => {
    
    return useMutation<SetSignupSourceMutation, TError, SetSignupSourceMutationVariables, TContext>(
      {
    mutationKey: ['SetSignupSource'],
    mutationFn: (variables?: SetSignupSourceMutationVariables) => fetchGql<SetSignupSourceMutation, SetSignupSourceMutationVariables>(SetSignupSourceDocument, variables)(),
    ...options
  }
    )};

export const UpdateUserProfileDocument = new TypedDocumentString(`
    mutation UpdateUserProfile($input: UpdateUserProfileInput!) {
  updateUserProfile(input: $input) {
    __typename
    ... on CurrentUser {
      id
      firstName
      lastName
      birthday
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useUpdateUserProfileMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateUserProfileMutation, TError, UpdateUserProfileMutationVariables, TContext>) => {
    
    return useMutation<UpdateUserProfileMutation, TError, UpdateUserProfileMutationVariables, TContext>(
      {
    mutationKey: ['UpdateUserProfile'],
    mutationFn: (variables?: UpdateUserProfileMutationVariables) => fetchGql<UpdateUserProfileMutation, UpdateUserProfileMutationVariables>(UpdateUserProfileDocument, variables)(),
    ...options
  }
    )};

export const ChangeUserPasswordDocument = new TypedDocumentString(`
    mutation ChangeUserPassword($input: ChangeUserPasswordInput!) {
  changeUserPassword(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useChangeUserPasswordMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<ChangeUserPasswordMutation, TError, ChangeUserPasswordMutationVariables, TContext>) => {
    
    return useMutation<ChangeUserPasswordMutation, TError, ChangeUserPasswordMutationVariables, TContext>(
      {
    mutationKey: ['ChangeUserPassword'],
    mutationFn: (variables?: ChangeUserPasswordMutationVariables) => fetchGql<ChangeUserPasswordMutation, ChangeUserPasswordMutationVariables>(ChangeUserPasswordDocument, variables)(),
    ...options
  }
    )};

export const LinkCurrentUserWithGoogleDocument = new TypedDocumentString(`
    mutation LinkCurrentUserWithGoogle($input: LinkUserToGoogleInput!) {
  linkCurrentUserWithGoogle(input: $input) {
    __typename
    ... on UserAccount {
      id
      provider
      email
      pictureUrl
      createdAt
      updatedAt
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useLinkCurrentUserWithGoogleMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<LinkCurrentUserWithGoogleMutation, TError, LinkCurrentUserWithGoogleMutationVariables, TContext>) => {
    
    return useMutation<LinkCurrentUserWithGoogleMutation, TError, LinkCurrentUserWithGoogleMutationVariables, TContext>(
      {
    mutationKey: ['LinkCurrentUserWithGoogle'],
    mutationFn: (variables?: LinkCurrentUserWithGoogleMutationVariables) => fetchGql<LinkCurrentUserWithGoogleMutation, LinkCurrentUserWithGoogleMutationVariables>(LinkCurrentUserWithGoogleDocument, variables)(),
    ...options
  }
    )};

export const UnlinkCurrentUserAccountDocument = new TypedDocumentString(`
    mutation UnlinkCurrentUserAccount($accountId: UserAccountId!) {
  unlinkCurrentUserAccount(accountId: $accountId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useUnlinkCurrentUserAccountMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UnlinkCurrentUserAccountMutation, TError, UnlinkCurrentUserAccountMutationVariables, TContext>) => {
    
    return useMutation<UnlinkCurrentUserAccountMutation, TError, UnlinkCurrentUserAccountMutationVariables, TContext>(
      {
    mutationKey: ['UnlinkCurrentUserAccount'],
    mutationFn: (variables?: UnlinkCurrentUserAccountMutationVariables) => fetchGql<UnlinkCurrentUserAccountMutation, UnlinkCurrentUserAccountMutationVariables>(UnlinkCurrentUserAccountDocument, variables)(),
    ...options
  }
    )};

export const UpdateUserPictureFromAccountDocument = new TypedDocumentString(`
    mutation UpdateUserPictureFromAccount($input: UpdateUserPictureFromAccountInput!) {
  updateUserPictureFromAccount(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useUpdateUserPictureFromAccountMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateUserPictureFromAccountMutation, TError, UpdateUserPictureFromAccountMutationVariables, TContext>) => {
    
    return useMutation<UpdateUserPictureFromAccountMutation, TError, UpdateUserPictureFromAccountMutationVariables, TContext>(
      {
    mutationKey: ['UpdateUserPictureFromAccount'],
    mutationFn: (variables?: UpdateUserPictureFromAccountMutationVariables) => fetchGql<UpdateUserPictureFromAccountMutation, UpdateUserPictureFromAccountMutationVariables>(UpdateUserPictureFromAccountDocument, variables)(),
    ...options
  }
    )};

export const RemoveCurrentUserPictureDocument = new TypedDocumentString(`
    mutation RemoveCurrentUserPicture {
  removeUserPicture {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useRemoveCurrentUserPictureMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RemoveCurrentUserPictureMutation, TError, RemoveCurrentUserPictureMutationVariables, TContext>) => {
    
    return useMutation<RemoveCurrentUserPictureMutation, TError, RemoveCurrentUserPictureMutationVariables, TContext>(
      {
    mutationKey: ['RemoveCurrentUserPicture'],
    mutationFn: (variables?: RemoveCurrentUserPictureMutationVariables) => fetchGql<RemoveCurrentUserPictureMutation, RemoveCurrentUserPictureMutationVariables>(RemoveCurrentUserPictureDocument, variables)(),
    ...options
  }
    )};

export const RequestUserEmailChangeDocument = new TypedDocumentString(`
    mutation RequestUserEmailChange($input: RequestEmailChangeInput!) {
  requestEmailChange(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useRequestUserEmailChangeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RequestUserEmailChangeMutation, TError, RequestUserEmailChangeMutationVariables, TContext>) => {
    
    return useMutation<RequestUserEmailChangeMutation, TError, RequestUserEmailChangeMutationVariables, TContext>(
      {
    mutationKey: ['RequestUserEmailChange'],
    mutationFn: (variables?: RequestUserEmailChangeMutationVariables) => fetchGql<RequestUserEmailChangeMutation, RequestUserEmailChangeMutationVariables>(RequestUserEmailChangeDocument, variables)(),
    ...options
  }
    )};

export const DeleteAccountDocument = new TypedDocumentString(`
    mutation DeleteAccount($input: DeleteAccountInput!) {
  deleteAccount(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useDeleteAccountMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<DeleteAccountMutation, TError, DeleteAccountMutationVariables, TContext>) => {
    
    return useMutation<DeleteAccountMutation, TError, DeleteAccountMutationVariables, TContext>(
      {
    mutationKey: ['DeleteAccount'],
    mutationFn: (variables?: DeleteAccountMutationVariables) => fetchGql<DeleteAccountMutation, DeleteAccountMutationVariables>(DeleteAccountDocument, variables)(),
    ...options
  }
    )};

export const CancelUserEmailChangeDocument = new TypedDocumentString(`
    mutation CancelUserEmailChange {
  cancelEmailChange {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useCancelUserEmailChangeMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CancelUserEmailChangeMutation, TError, CancelUserEmailChangeMutationVariables, TContext>) => {
    
    return useMutation<CancelUserEmailChangeMutation, TError, CancelUserEmailChangeMutationVariables, TContext>(
      {
    mutationKey: ['CancelUserEmailChange'],
    mutationFn: (variables?: CancelUserEmailChangeMutationVariables) => fetchGql<CancelUserEmailChangeMutation, CancelUserEmailChangeMutationVariables>(CancelUserEmailChangeDocument, variables)(),
    ...options
  }
    )};

export const RevokeUserSessionDocument = new TypedDocumentString(`
    mutation RevokeUserSession($input: RevokeSessionInput!) {
  revokeSession(input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on NotFoundRejection {
      message
    }
  }
}
    `);

export const useRevokeUserSessionMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RevokeUserSessionMutation, TError, RevokeUserSessionMutationVariables, TContext>) => {
    
    return useMutation<RevokeUserSessionMutation, TError, RevokeUserSessionMutationVariables, TContext>(
      {
    mutationKey: ['RevokeUserSession'],
    mutationFn: (variables?: RevokeUserSessionMutationVariables) => fetchGql<RevokeUserSessionMutation, RevokeUserSessionMutationVariables>(RevokeUserSessionDocument, variables)(),
    ...options
  }
    )};

export const WishlistListPageDocument = new TypedDocumentString(`
    query WishlistListPage($filters: PaginationFilters!) {
  wishlists(filters: $filters) {
    __typename
    ... on GetWishlistsPagedResponse {
      data {
        id
        title
        description
        logoUrl
        mode
        isPublic
        occasion
        events {
          id
          title
          icon
          eventDate
        }
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
    }
  }
}
    `);

export const useWishlistListPageQuery = <
      TData = WishlistListPageQuery,
      TError = unknown
    >(
      variables: WishlistListPageQueryVariables,
      options?: Omit<UseQueryOptions<WishlistListPageQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<WishlistListPageQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<WishlistListPageQuery, TError, TData>(
      {
    queryKey: ['WishlistListPage', variables],
    queryFn: fetchGql<WishlistListPageQuery, WishlistListPageQueryVariables>(WishlistListPageDocument, variables),
    ...options
  }
    )};

useWishlistListPageQuery.getKey = (variables: WishlistListPageQueryVariables) => ['WishlistListPage', variables];

useWishlistListPageQuery.rootKey = 'WishlistListPage';

export const UpdateWishlistDocument = new TypedDocumentString(`
    mutation UpdateWishlist($id: WishlistId!, $input: UpdateWishlistInput!) {
  updateWishlist(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useUpdateWishlistMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UpdateWishlistMutation, TError, UpdateWishlistMutationVariables, TContext>) => {
    
    return useMutation<UpdateWishlistMutation, TError, UpdateWishlistMutationVariables, TContext>(
      {
    mutationKey: ['UpdateWishlist'],
    mutationFn: (variables?: UpdateWishlistMutationVariables) => fetchGql<UpdateWishlistMutation, UpdateWishlistMutationVariables>(UpdateWishlistDocument, variables)(),
    ...options
  }
    )};

export const DeleteWishlistDocument = new TypedDocumentString(`
    mutation DeleteWishlist($id: WishlistId!) {
  deleteWishlist(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useDeleteWishlistMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<DeleteWishlistMutation, TError, DeleteWishlistMutationVariables, TContext>) => {
    
    return useMutation<DeleteWishlistMutation, TError, DeleteWishlistMutationVariables, TContext>(
      {
    mutationKey: ['DeleteWishlist'],
    mutationFn: (variables?: DeleteWishlistMutationVariables) => fetchGql<DeleteWishlistMutation, DeleteWishlistMutationVariables>(DeleteWishlistDocument, variables)(),
    ...options
  }
    )};

export const LinkWishlistToEventDocument = new TypedDocumentString(`
    mutation LinkWishlistToEvent($id: WishlistId!, $eventId: EventId!) {
  linkWishlistToEvent(id: $id, eventId: $eventId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useLinkWishlistToEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<LinkWishlistToEventMutation, TError, LinkWishlistToEventMutationVariables, TContext>) => {
    
    return useMutation<LinkWishlistToEventMutation, TError, LinkWishlistToEventMutationVariables, TContext>(
      {
    mutationKey: ['LinkWishlistToEvent'],
    mutationFn: (variables?: LinkWishlistToEventMutationVariables) => fetchGql<LinkWishlistToEventMutation, LinkWishlistToEventMutationVariables>(LinkWishlistToEventDocument, variables)(),
    ...options
  }
    )};

export const UnlinkWishlistFromEventDocument = new TypedDocumentString(`
    mutation UnlinkWishlistFromEvent($id: WishlistId!, $eventId: EventId!) {
  unlinkWishlistFromEvent(id: $id, eventId: $eventId) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useUnlinkWishlistFromEventMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<UnlinkWishlistFromEventMutation, TError, UnlinkWishlistFromEventMutationVariables, TContext>) => {
    
    return useMutation<UnlinkWishlistFromEventMutation, TError, UnlinkWishlistFromEventMutationVariables, TContext>(
      {
    mutationKey: ['UnlinkWishlistFromEvent'],
    mutationFn: (variables?: UnlinkWishlistFromEventMutationVariables) => fetchGql<UnlinkWishlistFromEventMutation, UnlinkWishlistFromEventMutationVariables>(UnlinkWishlistFromEventDocument, variables)(),
    ...options
  }
    )};

export const AddWishlistCoOwnerDocument = new TypedDocumentString(`
    mutation AddWishlistCoOwner($id: WishlistId!, $input: AddWishlistCoOwnerInput!) {
  addWishlistCoOwner(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    `);

export const useAddWishlistCoOwnerMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AddWishlistCoOwnerMutation, TError, AddWishlistCoOwnerMutationVariables, TContext>) => {
    
    return useMutation<AddWishlistCoOwnerMutation, TError, AddWishlistCoOwnerMutationVariables, TContext>(
      {
    mutationKey: ['AddWishlistCoOwner'],
    mutationFn: (variables?: AddWishlistCoOwnerMutationVariables) => fetchGql<AddWishlistCoOwnerMutation, AddWishlistCoOwnerMutationVariables>(AddWishlistCoOwnerDocument, variables)(),
    ...options
  }
    )};

export const RemoveWishlistCoOwnerDocument = new TypedDocumentString(`
    mutation RemoveWishlistCoOwner($id: WishlistId!) {
  removeWishlistCoOwner(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useRemoveWishlistCoOwnerMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RemoveWishlistCoOwnerMutation, TError, RemoveWishlistCoOwnerMutationVariables, TContext>) => {
    
    return useMutation<RemoveWishlistCoOwnerMutation, TError, RemoveWishlistCoOwnerMutationVariables, TContext>(
      {
    mutationKey: ['RemoveWishlistCoOwner'],
    mutationFn: (variables?: RemoveWishlistCoOwnerMutationVariables) => fetchGql<RemoveWishlistCoOwnerMutation, RemoveWishlistCoOwnerMutationVariables>(RemoveWishlistCoOwnerDocument, variables)(),
    ...options
  }
    )};

export const RemoveWishlistLogoDocument = new TypedDocumentString(`
    mutation RemoveWishlistLogo($id: WishlistId!) {
  removeWishlistLogo(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useRemoveWishlistLogoMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RemoveWishlistLogoMutation, TError, RemoveWishlistLogoMutationVariables, TContext>) => {
    
    return useMutation<RemoveWishlistLogoMutation, TError, RemoveWishlistLogoMutationVariables, TContext>(
      {
    mutationKey: ['RemoveWishlistLogo'],
    mutationFn: (variables?: RemoveWishlistLogoMutationVariables) => fetchGql<RemoveWishlistLogoMutation, RemoveWishlistLogoMutationVariables>(RemoveWishlistLogoDocument, variables)(),
    ...options
  }
    )};

export const WishlistPageDocument = new TypedDocumentString(`
    query WishlistPage($wishlistId: WishlistId!) {
  wishlist(id: $wishlistId) {
    __typename
    ... on Wishlist {
      id
      title
      description
      logoUrl
      ownerId
      coOwnerId
      mode
      isPublic
      publicToken
      occasion
      occasionDate
      owner {
        id
        firstName
        lastName
        pictureUrl
      }
      coOwner {
        id
        firstName
        lastName
        pictureUrl
      }
      events {
        id
        title
        icon
        eventDate
        kind
      }
      items {
        id
        name
        description
        url
        score
        isSuggested
        pictureUrl
        takers {
          userId
          takenAt
          isAnonymous
          user {
            id
            firstName
            lastName
            pictureUrl
          }
        }
        createdAt
      }
      createdAt
      updatedAt
    }
    ... on NotFoundRejection {
      __typename
    }
  }
}
    `);

export const useWishlistPageQuery = <
      TData = WishlistPageQuery,
      TError = unknown
    >(
      variables: WishlistPageQueryVariables,
      options?: Omit<UseQueryOptions<WishlistPageQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<WishlistPageQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<WishlistPageQuery, TError, TData>(
      {
    queryKey: ['WishlistPage', variables],
    queryFn: fetchGql<WishlistPageQuery, WishlistPageQueryVariables>(WishlistPageDocument, variables),
    ...options
  }
    )};

useWishlistPageQuery.getKey = (variables: WishlistPageQueryVariables) => ['WishlistPage', variables];

useWishlistPageQuery.rootKey = 'WishlistPage';

export const AdminListWishlistsForUserDocument = new TypedDocumentString(`
    query AdminListWishlistsForUser($filters: AdminWishlistPaginationFilters!) {
  adminWishlists(filters: $filters) {
    __typename
    ... on AdminGetWishlists {
      data {
        id
        title
        logoUrl
        coOwnerId
        mode
        createdAt
        events {
          id
          title
        }
      }
      pagination {
        totalPages
        totalElements
        pageNumber
        pageSize
      }
    }
  }
}
    `);

export const useAdminListWishlistsForUserQuery = <
      TData = AdminListWishlistsForUserQuery,
      TError = unknown
    >(
      variables: AdminListWishlistsForUserQueryVariables,
      options?: Omit<UseQueryOptions<AdminListWishlistsForUserQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminListWishlistsForUserQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminListWishlistsForUserQuery, TError, TData>(
      {
    queryKey: ['AdminListWishlistsForUser', variables],
    queryFn: fetchGql<AdminListWishlistsForUserQuery, AdminListWishlistsForUserQueryVariables>(AdminListWishlistsForUserDocument, variables),
    ...options
  }
    )};

useAdminListWishlistsForUserQuery.getKey = (variables: AdminListWishlistsForUserQueryVariables) => ['AdminListWishlistsForUser', variables];

useAdminListWishlistsForUserQuery.rootKey = 'AdminListWishlistsForUser';

export const AdminWishlistGetWishlistDocument = new TypedDocumentString(`
    query AdminWishlistGetWishlist($id: WishlistId!) {
  adminWishlist(id: $id) {
    __typename
    ... on Wishlist {
      id
      title
      description
      logoUrl
      mode
      createdAt
      updatedAt
      owner {
        id
        firstName
        lastName
        email
        pictureUrl
      }
      coOwner {
        id
        firstName
        lastName
        email
        pictureUrl
      }
      events {
        id
        title
        icon
        eventDate
      }
      items {
        id
        name
        url
        score
        isSuggested
        pictureUrl
        createdAt
        takers {
          userId
          takenAt
          user {
            id
            firstName
            lastName
          }
        }
      }
    }
  }
}
    `);

export const useAdminWishlistGetWishlistQuery = <
      TData = AdminWishlistGetWishlistQuery,
      TError = unknown
    >(
      variables: AdminWishlistGetWishlistQueryVariables,
      options?: Omit<UseQueryOptions<AdminWishlistGetWishlistQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<AdminWishlistGetWishlistQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<AdminWishlistGetWishlistQuery, TError, TData>(
      {
    queryKey: ['AdminWishlistGetWishlist', variables],
    queryFn: fetchGql<AdminWishlistGetWishlistQuery, AdminWishlistGetWishlistQueryVariables>(AdminWishlistGetWishlistDocument, variables),
    ...options
  }
    )};

useAdminWishlistGetWishlistQuery.getKey = (variables: AdminWishlistGetWishlistQueryVariables) => ['AdminWishlistGetWishlist', variables];

useAdminWishlistGetWishlistQuery.rootKey = 'AdminWishlistGetWishlist';

export const AdminUpdateWishlistDocument = new TypedDocumentString(`
    mutation AdminUpdateWishlist($id: WishlistId!, $input: UpdateWishlistInput!) {
  adminUpdateWishlist(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useAdminUpdateWishlistMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminUpdateWishlistMutation, TError, AdminUpdateWishlistMutationVariables, TContext>) => {
    
    return useMutation<AdminUpdateWishlistMutation, TError, AdminUpdateWishlistMutationVariables, TContext>(
      {
    mutationKey: ['AdminUpdateWishlist'],
    mutationFn: (variables?: AdminUpdateWishlistMutationVariables) => fetchGql<AdminUpdateWishlistMutation, AdminUpdateWishlistMutationVariables>(AdminUpdateWishlistDocument, variables)(),
    ...options
  }
    )};

export const AdminDeleteWishlistDocument = new TypedDocumentString(`
    mutation AdminDeleteWishlist($id: WishlistId!) {
  adminDeleteWishlist(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAdminDeleteWishlistMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminDeleteWishlistMutation, TError, AdminDeleteWishlistMutationVariables, TContext>) => {
    
    return useMutation<AdminDeleteWishlistMutation, TError, AdminDeleteWishlistMutationVariables, TContext>(
      {
    mutationKey: ['AdminDeleteWishlist'],
    mutationFn: (variables?: AdminDeleteWishlistMutationVariables) => fetchGql<AdminDeleteWishlistMutation, AdminDeleteWishlistMutationVariables>(AdminDeleteWishlistDocument, variables)(),
    ...options
  }
    )};

export const AdminRemoveWishlistLogoDocument = new TypedDocumentString(`
    mutation AdminRemoveWishlistLogo($id: WishlistId!) {
  adminRemoveWishlistLogo(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAdminRemoveWishlistLogoMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminRemoveWishlistLogoMutation, TError, AdminRemoveWishlistLogoMutationVariables, TContext>) => {
    
    return useMutation<AdminRemoveWishlistLogoMutation, TError, AdminRemoveWishlistLogoMutationVariables, TContext>(
      {
    mutationKey: ['AdminRemoveWishlistLogo'],
    mutationFn: (variables?: AdminRemoveWishlistLogoMutationVariables) => fetchGql<AdminRemoveWishlistLogoMutation, AdminRemoveWishlistLogoMutationVariables>(AdminRemoveWishlistLogoDocument, variables)(),
    ...options
  }
    )};

export const AdminRemoveWishlistCoOwnerDocument = new TypedDocumentString(`
    mutation AdminRemoveWishlistCoOwner($id: WishlistId!) {
  adminRemoveWishlistCoOwner(id: $id) {
    __typename
    ... on VoidOutput {
      success
    }
  }
}
    `);

export const useAdminRemoveWishlistCoOwnerMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminRemoveWishlistCoOwnerMutation, TError, AdminRemoveWishlistCoOwnerMutationVariables, TContext>) => {
    
    return useMutation<AdminRemoveWishlistCoOwnerMutation, TError, AdminRemoveWishlistCoOwnerMutationVariables, TContext>(
      {
    mutationKey: ['AdminRemoveWishlistCoOwner'],
    mutationFn: (variables?: AdminRemoveWishlistCoOwnerMutationVariables) => fetchGql<AdminRemoveWishlistCoOwnerMutation, AdminRemoveWishlistCoOwnerMutationVariables>(AdminRemoveWishlistCoOwnerDocument, variables)(),
    ...options
  }
    )};

export const AdminUpdateWishlistManagementDocument = new TypedDocumentString(`
    mutation AdminUpdateWishlistManagement($id: WishlistId!, $input: AdminUpdateWishlistManagementInput!) {
  adminUpdateWishlistManagement(id: $id, input: $input) {
    __typename
    ... on VoidOutput {
      success
    }
    ... on BusinessRuleRejection {
      code
      message
    }
  }
}
    `);

export const useAdminUpdateWishlistManagementMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<AdminUpdateWishlistManagementMutation, TError, AdminUpdateWishlistManagementMutationVariables, TContext>) => {
    
    return useMutation<AdminUpdateWishlistManagementMutation, TError, AdminUpdateWishlistManagementMutationVariables, TContext>(
      {
    mutationKey: ['AdminUpdateWishlistManagement'],
    mutationFn: (variables?: AdminUpdateWishlistManagementMutationVariables) => fetchGql<AdminUpdateWishlistManagementMutation, AdminUpdateWishlistManagementMutationVariables>(AdminUpdateWishlistManagementDocument, variables)(),
    ...options
  }
    )};

export const PublicWishlistDocument = new TypedDocumentString(`
    query PublicWishlist($token: String!) {
  publicWishlist(token: $token) {
    __typename
    ... on PublicWishlist {
      title
      description
      logoUrl
      occasion
      occasionDate
      mode
      ownerNames
      managedWishlistId
      reservationsHidden
      items {
        ...PublicItem
      }
    }
  }
}
    fragment PublicItem on PublicWishlistItem {
  id
  name
  description
  url
  pictureUrl
  score
  isReserved
  isReservedByMe
}`);

export const usePublicWishlistQuery = <
      TData = PublicWishlistQuery,
      TError = unknown
    >(
      variables: PublicWishlistQueryVariables,
      options?: Omit<UseQueryOptions<PublicWishlistQuery, TError, TData>, 'queryKey'> & { queryKey?: UseQueryOptions<PublicWishlistQuery, TError, TData>['queryKey'] }
    ) => {
    
    return useQuery<PublicWishlistQuery, TError, TData>(
      {
    queryKey: ['PublicWishlist', variables],
    queryFn: fetchGql<PublicWishlistQuery, PublicWishlistQueryVariables>(PublicWishlistDocument, variables),
    ...options
  }
    )};

usePublicWishlistQuery.getKey = (variables: PublicWishlistQueryVariables) => ['PublicWishlist', variables];

usePublicWishlistQuery.rootKey = 'PublicWishlist';

export const CreatePublicWishlistDocument = new TypedDocumentString(`
    mutation CreatePublicWishlist($input: CreatePublicWishlistInput!) {
  createPublicWishlist(input: $input) {
    __typename
    ... on Wishlist {
      id
    }
    ... on ValidationRejection {
      errors {
        field
        message
      }
    }
  }
}
    `);

export const useCreatePublicWishlistMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<CreatePublicWishlistMutation, TError, CreatePublicWishlistMutationVariables, TContext>) => {
    
    return useMutation<CreatePublicWishlistMutation, TError, CreatePublicWishlistMutationVariables, TContext>(
      {
    mutationKey: ['CreatePublicWishlist'],
    mutationFn: (variables?: CreatePublicWishlistMutationVariables) => fetchGql<CreatePublicWishlistMutation, CreatePublicWishlistMutationVariables>(CreatePublicWishlistDocument, variables)(),
    ...options
  }
    )};

export const SetWishlistPublicDocument = new TypedDocumentString(`
    mutation SetWishlistPublic($id: WishlistId!, $isPublic: Boolean!) {
  setWishlistPublic(id: $id, isPublic: $isPublic) {
    __typename
    ... on Wishlist {
      id
      isPublic
    }
  }
}
    `);

export const useSetWishlistPublicMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SetWishlistPublicMutation, TError, SetWishlistPublicMutationVariables, TContext>) => {
    
    return useMutation<SetWishlistPublicMutation, TError, SetWishlistPublicMutationVariables, TContext>(
      {
    mutationKey: ['SetWishlistPublic'],
    mutationFn: (variables?: SetWishlistPublicMutationVariables) => fetchGql<SetWishlistPublicMutation, SetWishlistPublicMutationVariables>(SetWishlistPublicDocument, variables)(),
    ...options
  }
    )};

export const RenewPublicWishlistLinkDocument = new TypedDocumentString(`
    mutation RenewPublicWishlistLink($id: WishlistId!) {
  renewPublicWishlistLink(id: $id) {
    __typename
    ... on Wishlist {
      id
    }
  }
}
    `);

export const useRenewPublicWishlistLinkMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<RenewPublicWishlistLinkMutation, TError, RenewPublicWishlistLinkMutationVariables, TContext>) => {
    
    return useMutation<RenewPublicWishlistLinkMutation, TError, RenewPublicWishlistLinkMutationVariables, TContext>(
      {
    mutationKey: ['RenewPublicWishlistLink'],
    mutationFn: (variables?: RenewPublicWishlistLinkMutationVariables) => fetchGql<RenewPublicWishlistLinkMutation, RenewPublicWishlistLinkMutationVariables>(RenewPublicWishlistLinkDocument, variables)(),
    ...options
  }
    )};

export const SetPublicItemReservationDocument = new TypedDocumentString(`
    mutation SetPublicItemReservation($token: String!, $itemId: ItemId!, $reserved: Boolean!) {
  setPublicItemReservation(token: $token, itemId: $itemId, reserved: $reserved) {
    __typename
    ... on PublicWishlistItem {
      ...PublicItem
    }
    ... on BusinessRuleRejection {
      code
    }
  }
}
    fragment PublicItem on PublicWishlistItem {
  id
  name
  description
  url
  pictureUrl
  score
  isReserved
  isReservedByMe
}`);

export const useSetPublicItemReservationMutation = <
      TError = unknown,
      TContext = unknown
    >(options?: UseMutationOptions<SetPublicItemReservationMutation, TError, SetPublicItemReservationMutationVariables, TContext>) => {
    
    return useMutation<SetPublicItemReservationMutation, TError, SetPublicItemReservationMutationVariables, TContext>(
      {
    mutationKey: ['SetPublicItemReservation'],
    mutationFn: (variables?: SetPublicItemReservationMutationVariables) => fetchGql<SetPublicItemReservationMutation, SetPublicItemReservationMutationVariables>(SetPublicItemReservationDocument, variables)(),
    ...options
  }
    )};
