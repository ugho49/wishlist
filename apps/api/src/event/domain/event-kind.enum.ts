/** What the event is for. */
export enum EventKind {
  /** A regular event: attendees share their wishlists for a date. */
  EVENT = 'event',
  /**
   * The container of a Secret Santa organized on its own. It holds the participants and their lists like any event,
   * but the app never presents it as an event: it only shows up among the Secret Santas.
   */
  SECRET_SANTA = 'secret_santa',
}
