export const environment = {
  env: import.meta.env.VITE_ENV as 'development' | 'e2e' | 'production',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  launchdarklyClientSideiD: import.meta.env.VITE_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID,
  appVersion: import.meta.env.VITE_APP_VERSION,
};
