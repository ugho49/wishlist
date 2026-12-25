import logoDark from '../../assets/logo/logo-dark.webp';
import logoLight from '../../assets/logo/logo-light.webp';
import wordmarkDark from '../../assets/logo/wordmark-dark.webp';
import wordmarkLight from '../../assets/logo/wordmark-light.webp';
import { useAppTheme } from '../../theme/ThemeProvider';
import { cn } from '../../utils/cn';

/** Artwork and natural size, so the browser reserves the room before loading. */
const LOGO_ARTWORK = {
  dark: {
    full: { src: logoDark, width: 709, height: 240 },
    wordmark: { src: wordmarkDark, width: 659, height: 200 },
  },
  light: {
    full: { src: logoLight, width: 716, height: 240 },
    wordmark: { src: wordmarkLight, width: 649, height: 200 },
  },
} as const;

interface LogoProps {
  /** `full`: genie + lettering, `wordmark`: the "wishlist" lettering alone (navigation bars). */
  variant?: 'full' | 'wordmark';
  /**
   * `auto` follows the theme (page and card surfaces). `dark`: white lettering for surfaces that are navy
   * in both themes, `light`: navy lettering.
   */
  tone?: keyof typeof LOGO_ARTWORK | 'auto';
  /** Height in pixels; the width follows the artwork. */
  height?: number;
  className?: string;
}

export const Logo = ({ variant = 'full', tone = 'auto', height = 48, className }: LogoProps) => {
  const { theme } = useAppTheme();
  const artwork = LOGO_ARTWORK[tone === 'auto' ? theme : tone][variant];

  return (
    <img
      src={artwork.src}
      width={artwork.width}
      height={artwork.height}
      alt="Wishlist"
      className={cn('block w-auto max-w-full object-contain', className)}
      style={{ height }}
    />
  );
};
