import { ConnectionError } from '../gql/fetcher';

/** An error whose message was written for the user: shown as it is. */
export class UserFacingError extends Error {}

export const errorMessage = (error: unknown) => {
  if (error instanceof UserFacingError) return error.message;
  if (error instanceof ConnectionError) return 'Connexion impossible : vérifiez votre réseau, puis réessayez';
  return "Une erreur s'est produite";
};
