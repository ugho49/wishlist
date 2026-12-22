import type { ComponentProps } from 'react';

import { cn } from '../../utils/cn';

/** Header of an event or a list: media, title and actions on a line, then the meta chips. */
export const PageHero = ({ className, ...props }: ComponentProps<'header'>) => (
  <header
    className={cn(
      "relative isolate grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-3xl border border-primary/10 bg-linear-160 from-primary/10 via-60% via-primary/3 to-card p-4 [grid-template-areas:'media_title_actions'_'meta_meta_meta'] md:gap-x-5 md:gap-y-2 md:p-6 md:[grid-template-areas:'media_title_actions'_'media_meta_actions']",
      'after:-z-10 after:-top-30 after:-right-20 after:pointer-events-none after:absolute after:size-70 after:rounded-full after:bg-radial after:from-primary/12 after:to-70% after:to-transparent',
      className,
    )}
    {...props}
  />
);

export const PageHeroMedia = ({ round = false, className, ...props }: ComponentProps<'div'> & { round?: boolean }) => (
  <div
    className={cn(
      'flex size-14 shrink-0 items-center justify-center text-3xl [grid-area:media] md:size-19 md:text-4xl [&>svg]:size-[1em]',
      round ? 'rounded-full' : 'rounded-2xl bg-card shadow-soft md:rounded-3xl',
      className,
    )}
    {...props}
  />
);

export const PageHeroTitle = ({ className, children, ...props }: ComponentProps<'h1'>) => (
  <h1
    className={cn(
      'text-foreground text-xl leading-tight [grid-area:title] [overflow-wrap:anywhere] md:self-end md:text-3xl',
      className,
    )}
    {...props}
  >
    {children}
  </h1>
);

export const PageHeroMeta = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('flex flex-wrap items-center gap-2 [grid-area:meta] md:self-start', className)} {...props} />
);

export const PageHeroActions = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('flex items-center gap-2 self-start [grid-area:actions] md:self-center', className)} {...props} />
);

/** Full-width rows below the meta are auto-placed in render order, so an absent row leaves no gap. */
export const PageHeroRow = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('col-span-full min-w-0 md:mt-3', className)} {...props} />
);

export const PageHeroAbout = ({ className, ...props }: ComponentProps<'div'>) => (
  <div
    className={cn('col-span-full mt-1 border-primary/20 border-t border-dashed pt-3 md:mt-3 md:pt-4', className)}
    {...props}
  />
);

type MetaChipTone = 'default' | 'accent' | 'success';

const META_CHIP_TONES: Record<MetaChipTone, string> = {
  default: 'bg-card font-medium text-muted-foreground [&>svg]:text-primary',
  accent: 'border-transparent bg-primary/10 font-semibold text-primary',
  success: 'border-transparent bg-success-soft font-semibold text-success',
};

const metaChipClasses = (tone: MetaChipTone) =>
  cn(
    'inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs leading-tight sm:px-3 sm:text-sm [&>svg]:size-4 [&>svg]:shrink-0',
    META_CHIP_TONES[tone],
  );

export const MetaChip = ({
  tone = 'default',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: MetaChipTone }) => (
  <span className={cn(metaChipClasses(tone), className)} {...props} />
);

export const MetaChipButton = ({
  tone = 'default',
  className,
  ...props
}: ComponentProps<'button'> & { tone?: MetaChipTone }) => (
  <button
    type="button"
    className={cn(
      metaChipClasses(tone),
      'relative transition-colors after:absolute after:-inset-1.5 hover:border-primary/60 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      className,
    )}
    {...props}
  />
);

export const SectionHeader = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('mb-3 flex min-h-10 items-center justify-between gap-2', className)} {...props} />
);

export const SectionTitle = ({
  count,
  className,
  children,
  ...props
}: ComponentProps<'h2'> & {
  /** Number of elements in the section, in a bubble after the title. */
  count?: number;
}) => (
  <h2 className={cn('flex items-center gap-2 text-foreground text-lg', className)} {...props}>
    {children}
    {count === undefined ? null : (
      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary/10 px-2 font-bold font-sans text-primary text-xs">
        {count}
      </span>
    )}
  </h2>
);
