export const environment = {
  env: import.meta.env.VITE_ENV as 'development' | 'e2e' | 'production',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  launchdarklyClientSideiD: import.meta.env.VITE_PUBLIC_LAUNCHDARKLY_CLIENT_SIDE_ID,
  /** Empty: nothing is sent to PostHog. */
  posthogToken: import.meta.env.VITE_POSTHOG_PROJECT_TOKEN,
  posthogHost: import.meta.env.VITE_POSTHOG_HOST,
  appVersion: import.meta.env.VITE_APP_VERSION,
};
