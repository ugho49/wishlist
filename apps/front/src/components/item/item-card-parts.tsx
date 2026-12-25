import type { ComponentProps } from 'react';
import type { AvatarGroupProps } from '../ui/avatar';
import type { BadgeProps } from '../ui/badge';
import type { ButtonProps } from '../ui/button';

import { cn } from '../../utils/cn';
import { RatingBubble } from '../common/Rating';
import { AvatarGroup } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

/**
 * Presentational pieces of the wish card, shared by ItemCard, its skeleton and the landing page mockups
 * so they always look the same. The card adapts to its own width (container queries), so it also works
 * two by two on a phone.
 */

export type ItemCardStyledProps = ComponentProps<'div'> & {
  /** `other`: reserved by someone else, the picture steps back. `me`: reserved by the current user. */
  reservedBy?: 'me' | 'other';
};

export const ItemCardStyled = ({ className, reservedBy, ...props }: ItemCardStyledProps) => (
  <div
    data-reserved-by={reservedBy}
    className={cn(
      'group/item @container relative isolate flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-soft transition-shadow duration-200 hover:shadow-lifted',
      reservedBy === 'me' && 'border-primary/60 ring-1 ring-primary/60',
      className,
    )}
    {...props}
  />
);

export const ItemImageContainer = ({ className, ...props }: ComponentProps<'div'>) => (
  <div
    className={cn(
      'relative flex aspect-square w-full @3xs:aspect-4/3 items-center justify-center overflow-hidden bg-muted',
      className,
    )}
    {...props}
  />
);

export const SuggestedBadge = ({ className, ...props }: BadgeProps) => (
  <Badge
    variant="gold"
    className={cn(
      'absolute top-2 left-2 z-2 max-w-[calc(100%-4rem)] @3xs:top-3 @3xs:left-3 @3xs:max-w-[calc(100%-4.75rem)] shadow-soft [&>span]:truncate [&>svg]:shrink-0',
      className,
    )}
    {...props}
  />
);

export type ReservedIndicatorProps = ComponentProps<'button'> & { isReservedByMe: boolean };

export const ReservedIndicator = ({ isReservedByMe, className, ...props }: ReservedIndicatorProps) => (
  <button
    type="button"
    className={cn(
      // The invisible border makes the tap target taller than the pill
      'absolute top-2 left-2 z-2 flex h-8 max-w-[calc(100%-1rem)] @3xs:top-3 @3xs:left-3 @3xs:max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full pr-1 pl-3 font-medium text-sm shadow-soft transition-shadow before:absolute before:-inset-2 hover:shadow-lifted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:size-4 [&>svg]:shrink-0',
      isReservedByMe ? 'bg-primary text-primary-foreground' : 'bg-success-soft text-success',
      className,
    )}
    {...props}
  />
);

export const ReservedAvatarGroup = ({ className, ...props }: AvatarGroupProps) => (
  <AvatarGroup className={cn('-space-x-1.5 *:size-6 *:text-[0.65rem] *:ring-success-soft', className)} {...props} />
);

export const RatingBubbleStyled = ({ className, ...props }: ComponentProps<typeof RatingBubble>) => (
  <RatingBubble className={cn('absolute right-2 bottom-2 z-2 @3xs:right-3 @3xs:bottom-3', className)} {...props} />
);

export const ItemContent = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('relative flex grow flex-col gap-1 p-3 @3xs:p-4', className)} {...props} />
);

export const ItemTitle = ({ className, children, ...props }: ComponentProps<'h3'>) => (
  <h3
    className={cn('wrap-anywhere line-clamp-2 font-heading font-medium text-base leading-snug @3xs:text-lg', className)}
    {...props}
  >
    {children}
  </h3>
);

export const ItemDescription = ({ className, ...props }: ComponentProps<'p'>) => (
  <p
    className={cn(
      'wrap-anywhere line-clamp-2 text-muted-foreground text-sm leading-normal @3xs:line-clamp-3',
      className,
    )}
    {...props}
  />
);

/** Above the link that covers the card content. */
export const ActionsContainer = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('relative z-1 mt-auto pt-3', className)} {...props} />
);

export const ReservedButton = ({ className, ...props }: ButtonProps) => (
  <Button fullWidth className={cn('h-10', className)} {...props} />
);

export const ItemFooter = ({ className, ...props }: ComponentProps<'p'>) => (
  <p className={cn('pt-1 text-muted-foreground text-xs', className)} {...props} />
);
