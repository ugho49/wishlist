export const MASKED = '[REDACTED]';

/** Deeper levels are not written: the logger cuts them too. */
const MAX_DEPTH = 6;

/** Fields holding a secret, whatever the case and the prefix (`oldPassword`, `refreshToken`, `publicToken`...). */
const SECRET_FIELD_SUFFIXES = [
  'password',
  'passwordhash',
  'token',
  'tokenhash',
  'secret',
  'apikey',
  'privatekey',
  'verificationcode',
];

const SECRET_FIELDS = new Set([
  'authorization',
  'cookie',
  'credential',
  'credentials',
  // The keys and the address of a browser's push subscription: together, they are enough to notify its owner
  'endpoint',
  'p256dh',
]);

/** Links whose last segment, or a parameter, is enough to act: reset a password, see a draw, join, read a list. */
const SECRET_PATH = /(\/secret-santas\/(?:join|draw)\/|\/lists\/)(?!new\b)[^/?#\s"'<>]+/g;
const SECRET_PARAMETER = /([?&](?:token|code)=)[^&#\s"'<>]+/g;

export function isSecretField(name: string): boolean {
  const field = name.toLowerCase();

  return SECRET_FIELDS.has(field) || SECRET_FIELD_SUFFIXES.some(suffix => field.endsWith(suffix));
}

function maskText(text: string): string {
  return text.replace(SECRET_PATH, `$1${MASKED}`).replace(SECRET_PARAMETER, `$1${MASKED}`);
}

/**
 * A copy of `data` without its secrets, to be logged: the secret fields are masked at any level, and so are the secrets
 * of the links found in the texts. Errors, dates and the like are kept as they are, for their own serializer.
 */
export function maskSecrets(
  data: unknown,
  options: { isSecret?: (field: string) => boolean; depth?: number } = {},
): unknown {
  const { isSecret = isSecretField, depth = 0 } = options;

  if (typeof data === 'string') return maskText(data);
  if (data === null || typeof data !== 'object') return data;
  if (data instanceof Blob || ArrayBuffer.isView(data)) return '[binary]';
  if (data instanceof Error || typeof (data as { toJSON?: unknown }).toJSON === 'function') return data;
  if (depth >= MAX_DEPTH) return '[…]';

  const next = { isSecret, depth: depth + 1 };
  if (Array.isArray(data)) return data.map(item => maskSecrets(item, next));

  return Object.fromEntries(
    Object.entries(data).map(([field, value]) => [
      field,
      isSecret(field) && value !== null && value !== undefined ? MASKED : maskSecrets(value, next),
    ]),
  );
}
