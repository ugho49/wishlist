import type { ComponentProps } from 'react';

import { createLink } from '@tanstack/react-router';

import { cn } from '../../utils/cn';

/** Text link to another site or to a mailbox. For a route, use `RouterLink`. */
export const TextLink = ({ className, ...props }: ComponentProps<'a'>) => (
  <a
    className={cn(
      'rounded-sm text-primary underline decoration-primary/50 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      className,
    )}
    {...props}
  />
);

/**
 * Text link to a route, with typed `to`, `params` and `search`.
 * For a button that navigates, use `<Button asChild><Link to="…">` (TanStack `Link`) instead.
 *
 * @example
 * <RouterLink to="/events/$eventId" params={{ eventId }}>Voir l'évènement</RouterLink>
 */
export const RouterLink = createLink(TextLink);
