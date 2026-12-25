export const MAX_EVENTS_BY_LIST = 10;

/** What the API accepts, in characters unless said otherwise. Its schemas and the forms of the front share them. */
export const INPUT_LIMITS = {
  email: 200,
  /** A first name, or a last name. */
  personName: 50,
  passwordMin: 8,
  passwordMax: 50,
  /** Of an event, a list or a Secret Santa. */
  title: 100,
  description: 2000,
  itemName: 40,
  itemDescription: 120,
  url: 1000,
  /** People: every invitation sends an email. */
  invitedAttendees: 100,
} as const;

export const ACCEPTED_IMG_FORMATS = ['png', 'jpeg', 'jpg', 'webp', 'gif', 'avif', 'heic', 'heif', 'tiff', 'tif', 'svg'];

/** Why an uploaded picture was refused, shown to the user as it is. */
export const PICTURE_REFUSALS = {
  tooLarge: 'Le fichier doit faire 6 Mo au maximum',
  notSupported: "Le fichier n'est pas une image supportée par le serveur",
} as const;
