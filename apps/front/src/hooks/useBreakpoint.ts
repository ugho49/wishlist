import { useMediaQuery } from 'usehooks-ts';

/** The breakpoints of `styles.css`. */
const BREAKPOINTS = { sm: '37.5rem', md: '56.25rem', lg: '75rem', xl: '96rem' } as const;

/**
 * True from this breakpoint up. Only for what CSS cannot do (another component or prop on phones);
 * otherwise use Tailwind's `md:` variants.
 */
export const useBreakpoint = (breakpoint: keyof typeof BREAKPOINTS) =>
  useMediaQuery(`(min-width: ${BREAKPOINTS[breakpoint]})`);
