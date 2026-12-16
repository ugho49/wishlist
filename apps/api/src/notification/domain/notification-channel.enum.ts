export enum NotificationChannel {
  EMAIL = 'email',
  EMAIL_AND_PUSH = 'email_and_push',
  PUSH = 'push',
  /** Only for the notifications that can be turned off */
  NONE = 'none',
}

export function includesEmail(channel: NotificationChannel): boolean {
  return channel === NotificationChannel.EMAIL || channel === NotificationChannel.EMAIL_AND_PUSH;
}

export function includesPush(channel: NotificationChannel): boolean {
  return channel === NotificationChannel.PUSH || channel === NotificationChannel.EMAIL_AND_PUSH;
}
