/** An error whose message was written for the user: shown as it is. */
export class UserFacingError extends Error {}

export const errorMessage = (error: unknown) =>
  error instanceof UserFacingError ? error.message : "Une erreur s'est produite";
