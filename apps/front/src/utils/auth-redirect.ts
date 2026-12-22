const DEFAULT_REDIRECT = '/';

/**
 * Where to go after signing in or up. The value comes from the address, so only a path of this app is
 * followed: anything else (another site, a script) falls back to the home page.
 */
export const safeRedirectUrl = (redirectUrl: string | undefined): string => {
  if (!redirectUrl) return DEFAULT_REDIRECT;

  try {
    const { origin } = globalThis.location;
    const url = new URL(redirectUrl, origin);
    return redirectUrl.startsWith('/') && url.origin === origin
      ? `${url.pathname}${url.search}${url.hash}`
      : DEFAULT_REDIRECT;
  } catch {
    return DEFAULT_REDIRECT;
  }
};
