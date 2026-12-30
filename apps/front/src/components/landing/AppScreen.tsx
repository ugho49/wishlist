import type { ResolvedTheme } from '../../theme/theme-preference';
import type { Screenshot } from './landing-screens';

import { cn } from '../../utils/cn';
import { DESKTOP_SIZE, PHONE_SIZE } from './landing-screens';

type AppScreenProps = {
  /** What the screen shows, for those who don't see it. */
  alt: string;
  phone: Screenshot;
  /** Takes the place of the phone from `md`, in a browser window. */
  desktop?: Screenshot;
  /** At the top of the page: loaded before the other pictures. */
  priority?: boolean;
  className?: string;
};

const THEME_CLASSES: Record<ResolvedTheme, string> = { light: 'dark:hidden', dark: 'hidden dark:block' };

/**
 * A screenshot of the app in its device, in the theme of the page. Both themes are there and the styles choose, since the
 * pages written by the build don't know the theme of the visitor. The hidden one is never downloaded, as it is `lazy`.
 */
export const AppScreen = ({ alt, phone, desktop, priority = false, className }: AppScreenProps) => {
  // The same picture for both, like a scene at night
  const themes: ResolvedTheme[] = phone.light === phone.dark ? ['light'] : ['light', 'dark'];

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[2.25rem] border-6 border-card bg-card shadow-lifted ring-1 ring-border',
        desktop && 'md:rounded-2xl md:border-0',
        className,
      )}
    >
      {desktop ? (
        <div aria-hidden className="hidden h-8 items-center gap-1.5 border-b px-3.5 md:flex">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
        </div>
      ) : null}
      {themes.map(theme => (
        <picture key={theme} className={themes.length > 1 ? THEME_CLASSES[theme] : undefined}>
          {/* The width of `md` */}
          {desktop ? <source media="(min-width: 56.25rem)" srcSet={desktop[theme]} {...DESKTOP_SIZE} /> : null}
          <img
            loading="lazy"
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            src={phone[theme]}
            {...PHONE_SIZE}
            alt={alt}
            className="block h-auto w-full"
          />
        </picture>
      ))}
    </div>
  );
};
