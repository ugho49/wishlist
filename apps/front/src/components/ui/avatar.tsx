import type { ComponentProps, ReactNode } from 'react';

import { UserRound } from 'lucide-react';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import { Children } from 'react';

import { cn } from '../../utils/cn';

export type AvatarProps = Omit<ComponentProps<typeof AvatarPrimitive.Root>, 'children'> & {
  src?: string | null;
  alt?: string;
  square?: boolean;
  /** Shown without a picture, or until it loads: initials or an icon. */
  children?: ReactNode;
  onLoadingStatusChange?: (status: 'idle' | 'loading' | 'loaded' | 'error') => void;
};

/** 40px by default: set another size with `className="size-8"`. */
export const Avatar = ({
  src,
  alt = '',
  square = false,
  className,
  children,
  onLoadingStatusChange,
  ...props
}: AvatarProps) => (
  <AvatarPrimitive.Root
    className={cn(
      'relative inline-flex size-10 shrink-0 select-none items-center justify-center overflow-hidden bg-secondary font-medium text-secondary-foreground',
      square ? 'rounded-xl' : 'rounded-full',
      className,
    )}
    {...props}
  >
    {src ? (
      <AvatarPrimitive.Image
        src={src}
        alt={alt}
        className="size-full object-cover"
        onLoadingStatusChange={onLoadingStatusChange}
      />
    ) : null}
    <AvatarPrimitive.Fallback className="flex size-full items-center justify-center [&_svg]:size-[55%]">
      {children ?? <UserRound aria-hidden />}
    </AvatarPrimitive.Fallback>
  </AvatarPrimitive.Root>
);

export type AvatarGroupProps = ComponentProps<'div'> & {
  /** Avatars shown before "+N". */
  max?: number;
  /** When only some of the avatars are given. */
  total?: number;
};

export const AvatarGroup = ({ max = 5, total, className, children, ...props }: AvatarGroupProps) => {
  const avatars = Children.toArray(children);
  const shown = avatars.slice(0, max);
  const hidden = (total ?? avatars.length) - shown.length;

  return (
    <div className={cn('-space-x-2 flex items-center *:ring-2 *:ring-card', className)} {...props}>
      {shown}
      {hidden > 0 ? (
        <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-medium text-secondary-foreground text-xs">
          +{hidden}
        </span>
      ) : null}
    </div>
  );
};
