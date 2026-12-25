/** The notifications a user can route to email and/or push. Account emails (welcome, password...) stay emails. */
export enum NotificationType {
  /** Daily digest of the items added by the other attendees */
  NEW_ITEMS = 'new_items',
  /** Added to an event */
  ADDED_TO_EVENT = 'added_to_event',
  /** An admin of an event asked to fill the wishlist */
  WISHLIST_REMINDER = 'wishlist_reminder',
  /** Added as co-owner of a wishlist */
  ADDED_AS_CO_OWNER = 'added_as_co_owner',
  /** Secret Santa draw and cancellation */
  SECRET_SANTA = 'secret_santa',
  /** 30 days before the user's birthday */
  BIRTHDAY_REMINDER = 'birthday_reminder',
  /** What is new in the app, from time to time */
  NEWS = 'news',
}
