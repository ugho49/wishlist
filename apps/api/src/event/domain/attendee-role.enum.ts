export enum AttendeeRole {
  CREATOR = 'creator',
  ADMIN = 'admin',
  PARTICIPANT = 'participant',
}

/** What an attendee can be made: nobody becomes the creator that way. */
export type AssignableRole = Exclude<AttendeeRole, AttendeeRole.CREATOR>;
