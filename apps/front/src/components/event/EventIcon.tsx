import { CalendarDays } from 'lucide-react';

import { cn } from '../../utils/cn';

type SizeVariant = 'small' | 'medium' | 'large';

const EMOJI_SIZES: Record<SizeVariant, string> = {
  small: 'text-[1.2rem]',
  medium: 'text-[1.8rem]',
  large: 'text-[2rem] md:text-[2.6rem]',
};

const ICON_SIZES: Record<SizeVariant, string> = {
  small: 'size-5',
  medium: 'size-7',
  large: 'size-8 md:size-10',
};

export type EventIconProps = {
  icon?: string;
  className?: string;
  size?: SizeVariant;
};

export const EventIcon = ({ icon, className, size = 'medium' }: EventIconProps) => {
  if (!icon) {
    return <CalendarDays aria-hidden className={cn('shrink-0 text-primary', ICON_SIZES[size], className)} />;
  }

  return <span className={cn('shrink-0 self-center leading-none', EMOJI_SIZES[size], className)}>{icon}</span>;
};
