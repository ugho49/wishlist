import genieCalendar from '../../assets/mascot/genie-calendar.webp';
import genieHello from '../../assets/mascot/genie-hello.webp';
import genieLost from '../../assets/mascot/genie-lost.webp';
import geniePeek from '../../assets/mascot/genie-peek.webp';
import genieSanta from '../../assets/mascot/genie-santa.webp';
import genieShh from '../../assets/mascot/genie-shh.webp';
import genieWishlist from '../../assets/mascot/genie-wishlist.webp';
import { cn } from '../../utils/cn';

/** The genie's poses, one per situation, with their natural size so the browser reserves the room before loading. */
const GENIE_ARTWORK = {
  hello: { src: genieHello, width: 604, height: 560 },
  calendar: { src: genieCalendar, width: 344, height: 377 },
  wishlist: { src: genieWishlist, width: 375, height: 385 },
  santa: { src: genieSanta, width: 357, height: 400 },
  lost: { src: genieLost, width: 349, height: 411 },
  shh: { src: genieShh, width: 361, height: 480 },
  /** Head and hands resting on an edge: the bottom of the artwork is cut flat to sit on a frame. */
  peek: { src: geniePeek, width: 440, height: 360 },
} as const;

export type GenieVariant = keyof typeof GENIE_ARTWORK;

/** Sticker outline so the navy contours (topknot, "?") stay readable on navy surfaces. */
const OUTLINE_ON_NAVY =
  '[filter:drop-shadow(1.5px_0_0_#fff)_drop-shadow(-1.5px_0_0_#fff)_drop-shadow(0_1.5px_0_#fff)_drop-shadow(0_-1.5px_0_#fff)]';
const OUTLINE_IN_DARK_THEME =
  'dark:[filter:drop-shadow(1px_0_0_#cfe7f3)_drop-shadow(-1px_0_0_#cfe7f3)_drop-shadow(0_1px_0_#cfe7f3)_drop-shadow(0_-1px_0_#cfe7f3)]';

export type GenieProps = {
  /** What the genie is up to, to match the situation. */
  variant?: GenieVariant;
  /** Height in pixels, or as a CSS length when it follows something else (`grounded` needs pixels). */
  size?: number | string;
  /** Gentle float (disabled with prefers-reduced-motion). */
  floating?: boolean;
  /** Soft shadow under the genie, which shrinks while it floats up. */
  grounded?: boolean;
  /** White outline for surfaces that are navy in both themes; the dark theme adds its own outline. */
  onDark?: boolean;
  /** Load the artwork right away (above the fold); otherwise the browser loads it when it gets close. */
  eager?: boolean;
  className?: string;
};

/** The genie mascot as a decorative illustration. */
export const Genie = ({
  variant = 'hello',
  size = 150,
  floating = false,
  grounded = false,
  onDark = false,
  eager = false,
  className,
}: GenieProps) => (
  <div className={cn('inline-flex shrink-0 flex-col items-center', className)}>
    <img
      src={GENIE_ARTWORK[variant].src}
      width={GENIE_ARTWORK[variant].width}
      height={GENIE_ARTWORK[variant].height}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cn(
        'block w-auto max-w-none',
        onDark ? OUTLINE_ON_NAVY : OUTLINE_IN_DARK_THEME,
        floating && 'animate-genie-float',
      )}
      style={{ height: size }}
    />
    {grounded && typeof size === 'number' ? (
      <span
        className={cn('rounded-[50%] bg-primary/15', floating && 'animate-genie-ground')}
        style={{
          width: Math.round(size * 0.35),
          height: Math.max(6, Math.round(size * 0.045)),
          marginTop: Math.round(size * 0.03),
        }}
      />
    ) : null}
  </div>
);
