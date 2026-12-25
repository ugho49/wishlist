import type { CSSProperties } from 'react';

/**
 * Styles shared by every email, on the same tokens as the app (apps/front/src/styles.css).
 *
 * Emails carry their light colors inline, because some clients drop the style sheets. The night version lives
 * in `darkStyles`, for the clients that read it (Apple Mail, iOS, Outlook on Mac and mobile): an element that changes
 * color there needs one of the `className`s it lists. Gmail ignores it and darkens the light version by itself.
 */
export const colors = {
  background: '#eef4f6',
  card: '#ffffff',
  foreground: '#14293a',
  muted: '#566b7a',
  border: '#dce6eb',
  primary: '#255376',
  primaryForeground: '#ffffff',
  accent: '#e6eff3',
  gold: '#fff4d6',
  goldForeground: '#7a5200',
  brand: '#255376',
  /** Top of the Secret Santa night (secret-santa-draw.jpg starts with it) */
  night: '#0b2234',
} as const;

const dark = {
  background: '#0b1824',
  card: '#122433',
  foreground: '#e6f0f5',
  muted: '#9bb3c2',
  border: '#223c50',
  primary: '#a3d8ef',
  primaryForeground: '#06283f',
  accent: '#1d374b',
  accentForeground: '#cfe7f3',
  gold: '#3a2f12',
  goldForeground: '#fcd673',
} as const;

/**
 * Inter and Fredoka load where the client allows web fonts; Gmail and Outlook show the fallbacks. The files are those of
 * the front (apps/front/public/fonts). Inside of a media query, because Outlook on Windows would otherwise read the rule
 * and show Times New Roman instead of the fallbacks.
 */
export const fontStyles = `
@media screen {
  @font-face { font-family: 'Inter'; font-weight: 100 900; src: url('https://wishlistapp.fr/fonts/inter-latin.woff2') format('woff2'); }
  @font-face { font-family: 'Fredoka'; font-weight: 300 700; src: url('https://wishlistapp.fr/fonts/fredoka-latin.woff2') format('woff2'); }
}
`;
export const fontFamily = "'Inter', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
export const headingFontFamily = "'Fredoka', 'Trebuchet MS', 'Segoe UI', Arial, sans-serif";

/** The images are served by the front: apps/front/public/email. */
export const assetsBaseUrl = 'https://wishlistapp.fr/email';

/**
 * Phones: less padding, and a button across the card. React-email moves the padding of a `Section` to a cell inside of
 * it, out of reach of its class: only `Column` and the texts can change theirs.
 */
export const mobileStyles = `
@media (max-width: 600px) {
  .m-card { padding: 28px 20px !important; }
  .m-title { font-size: 25px !important; line-height: 31px !important; }
  .m-button { display: block !important; }
}
`;

export const darkStyles = `
@media (prefers-color-scheme: dark) {
  .d-page, .d-page td[dir] { background-color: ${dark.background} !important; }
  .d-card { background-color: ${dark.card} !important; border-color: ${dark.border} !important; }
  .d-title { color: ${dark.foreground} !important; }
  .d-text { color: ${dark.muted} !important; }
  .d-link { color: ${dark.primary} !important; }
  .d-border { border-color: ${dark.border} !important; }
  .d-button { background-color: ${dark.primary} !important; color: ${dark.primaryForeground} !important; }
  .d-tile { background-color: ${dark.accent} !important; color: ${dark.accentForeground} !important; }
  .d-tile-gold { background-color: ${dark.gold} !important; color: ${dark.goldForeground} !important; }
}
`;

export const page: CSSProperties = {
  backgroundColor: colors.background,
  fontFamily,
  margin: 0,
  padding: 0,
};

export const container: CSSProperties = {
  width: '100%',
  maxWidth: '584px',
  margin: '0 auto',
  padding: '24px 12px',
};

export const header: CSSProperties = {
  backgroundColor: colors.brand,
  borderRadius: '24px 24px 0 0',
};

export const wordmark: CSSProperties = {
  // The alternative text, while the images are blocked
  color: colors.primaryForeground,
  display: 'inline-block',
  fontFamily: headingFontFamily,
  fontSize: '24px',
  verticalAlign: 'middle',
};

export const card: CSSProperties = {
  backgroundColor: colors.card,
  border: `1px solid ${colors.border}`,
  borderTop: 'none',
  borderRadius: '0 0 24px 24px',
  // Outlook and old clients collapse the borders by default, which drops the rounded corners
  borderCollapse: 'separate',
};

export const cardContent: CSSProperties = {
  padding: '36px 40px',
};

export const title: CSSProperties = {
  color: colors.foreground,
  fontFamily: headingFontFamily,
  fontSize: '29px',
  lineHeight: '36px',
  fontWeight: 600,
  margin: '0 0 12px',
  overflowWrap: 'anywhere',
};

export const paragraph: CSSProperties = {
  color: colors.muted,
  fontFamily,
  fontSize: '16px',
  lineHeight: '26px',
  margin: '0 0 12px',
};

export const strong: CSSProperties = {
  color: colors.foreground,
  fontWeight: 600,
};

export const button: CSSProperties = {
  backgroundColor: colors.primary,
  borderRadius: '12px',
  color: colors.primaryForeground,
  display: 'inline-block',
  fontFamily,
  fontSize: '16px',
  fontWeight: 600,
  lineHeight: '24px',
  padding: '13px 28px',
  textAlign: 'center',
  textDecoration: 'none',
};

export const link: CSSProperties = {
  color: colors.primary,
  fontWeight: 600,
  // react-email's Link sets `text-decoration-line: none`; the shorthand is for older clients
  textDecorationLine: 'underline',
  textDecoration: 'underline',
};

/** The bordered block that holds what the email is about: an event, a list, an address. */
export const panel: CSSProperties = {
  border: `1px solid ${colors.border}`,
  borderCollapse: 'separate',
  borderRadius: '16px',
  margin: '24px 0',
  padding: '0 16px',
};

/** A code to copy by hand: wide digits, that a client does not take for a phone number once spaced out. */
export const code: CSSProperties = {
  border: `1px solid ${colors.border}`,
  borderRadius: '16px',
  color: colors.foreground,
  fontFamily,
  fontSize: '32px',
  fontWeight: 700,
  letterSpacing: '8px',
  lineHeight: '40px',
  margin: '24px 0',
  padding: '16px 8px 16px 16px',
  textAlign: 'center',
};

export const rowTitle: CSSProperties = {
  color: colors.foreground,
  fontFamily,
  fontSize: '16px',
  fontWeight: 600,
  lineHeight: '22px',
  margin: 0,
  overflowWrap: 'anywhere',
};

export const rowText: CSSProperties = {
  color: colors.muted,
  fontFamily,
  fontSize: '14px',
  lineHeight: '20px',
  margin: '2px 0 0',
  overflowWrap: 'anywhere',
};

export const tile: CSSProperties = {
  borderRadius: '14px',
  fontFamily: headingFontFamily,
  fontSize: '16px',
  fontWeight: 600,
  height: '48px',
  lineHeight: '48px',
  textAlign: 'center',
  whiteSpace: 'nowrap',
  width: '60px',
};

export const note: CSSProperties = {
  borderTop: `1px solid ${colors.border}`,
  color: colors.muted,
  fontFamily,
  fontSize: '14px',
  lineHeight: '22px',
  margin: '28px 0 0',
  padding: '20px 0 0',
};

export const footer: CSSProperties = {
  color: colors.muted,
  fontFamily,
  fontSize: '13px',
  lineHeight: '20px',
  margin: 0,
  padding: '20px 24px 0',
  textAlign: 'center',
};
