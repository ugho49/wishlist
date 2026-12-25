import { UserRound } from 'lucide-react';

import { cn } from '../../utils/cn';
import { Avatar } from '../ui/avatar';

export type WishlistAvatarProps = {
  src?: string;
  /** 64px by default: set another size with `className="size-8"`. */
  className?: string;
};

export const WishlistAvatar = ({ src, className }: WishlistAvatarProps) => (
  <Avatar src={src} className={cn('size-16 text-primary', className)}>
    <UserRound aria-hidden />
  </Avatar>
);
