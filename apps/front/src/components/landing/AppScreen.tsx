import type { Screenshot } from './landing-screens';

import { useAppTheme } from '../../theme/ThemeProvider';
import { cn } from '../../utils/cn';
import { DESKTOP_SIZE, PHONE_SIZE } from './landing-screens';

type AppScreenProps = {
  /** What the screen shows, for those who don't see it. */
  alt: string;
  phone: Screenshot;
  /** Takes the place of the phone from `md`, in a browser window. */
  desktop?: Screenshot;
  /** Load the picture right away (top of the page); otherwise the browser loads it when it gets close. */
  eager?: boolean;
  className?: string;
};

/** A screenshot of the app in its device, in the theme of the page. */
export const AppScreen = ({ alt, phone, desktop, eager = false, className }: AppScreenProps) => {
  const { theme } = useAppTheme();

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
      <picture>
        {/* The width of `md` */}
        {desktop ? <source media="(min-width: 56.25rem)" srcSet={desktop[theme]} {...DESKTOP_SIZE} /> : null}
        <img
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          src={phone[theme]}
          {...PHONE_SIZE}
          alt={alt}
          className="block h-auto w-full"
        />
      </picture>
    </div>
  );
};
