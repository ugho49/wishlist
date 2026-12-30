export const environment = {
  env: import.meta.env.VITE_ENV as 'development' | 'e2e' | 'production',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  launchdarklyClientSideiD: import.meta.env.VITE_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID,
  /** Our tag at Amazon Partenaires (`name-21`). Empty, the links to Amazon stay as they are. */
  amazonPartnerTag: import.meta.env.VITE_AMAZON_PARTNER_TAG as string | undefined,
  appVersion: import.meta.env.VITE_APP_VERSION,
};
