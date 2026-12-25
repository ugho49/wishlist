import { createHash } from 'node:crypto';

const DIGITS = '0123456789';
const DIGITS_AND_LETTERS = `${DIGITS}abcdefghijklmnopqrstuvwxyz`;

function drawCharacters(alphabet: string, length: number): string {
  /** Largest multiple of the alphabet size a byte can hold: bytes above it are drawn again, so every character is equally likely. */
  const unbiasedByteLimit = 256 - (256 % alphabet.length);
  let characters = '';

  while (characters.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
      if (byte < unbiasedByteLimit && characters.length < length) {
        characters += alphabet[byte % alphabet.length];
      }
    }
  }

  return characters;
}

/**
 * A token of lowercase letters and digits from a cryptographically secure source, for the codes
 * sent by email (reset password, email change): `Math.random()` can be predicted from its outputs.
 */
export function generateRandomToken(length: number): string {
  return drawCharacters(DIGITS_AND_LETTERS, length);
}

/** Digits only, for a code that is typed by hand. So short, it needs a limit on the tries and a slow hash. */
export function generateRandomCode(length: number): string {
  return drawCharacters(DIGITS, length);
}

/**
 * What the database keeps of a secret sent to someone: a copy of the database does not give the links away. No salt:
 * the tokens are random and long.
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
