/** What Google says of whoever signed in there. Someone may have a single name, and refuse to share their address. */
export type GoogleAccount = {
  id: string;
  email?: string;
  isEmailVerified: boolean;
  firstName?: string;
  lastName?: string;
  pictureUrl?: string;
};

export interface GoogleAccountProvider {
  /** From the code that the Google popup gives, which works once. */
  getAccountFromCode(code: string): Promise<GoogleAccount>;
}
