export const MAX_EVENTS_BY_LIST = 10;

export const ACCEPTED_IMG_FORMATS = ['png', 'jpeg', 'jpg', 'webp', 'gif', 'avif', 'heic', 'heif', 'tiff', 'tif', 'svg'];

/** Why an uploaded picture was refused, shown to the user as it is. */
export const PICTURE_REFUSALS = {
  tooLarge: 'Le fichier doit faire 6 Mo au maximum',
  notSupported: "Le fichier n'est pas une image supportée par le serveur",
} as const;
