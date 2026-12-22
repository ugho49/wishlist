import type { ComponentProps, ReactNode } from 'react';
import type { ButtonProps } from '../ui/button';

import { Gift } from 'lucide-react';

import { cn } from '../../utils/cn';
import { Button } from '../ui/button';

import '../secret-santa/secret-santa-animations.css';

/** Full-width row of the event header. */
export const SecretSantaRow = ({ className, ...props }: ComponentProps<'section'>) => (
  <section
    className={cn(
      'relative col-span-full mt-1 flex min-w-0 select-none flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t pt-4 md:mt-3',
      className,
    )}
    {...props}
  />
);

export const SecretSantaRowActions = ({ className, ...props }: ComponentProps<'div'>) => (
  <div className={cn('flex flex-wrap items-center gap-2', className)} {...props} />
);

export const SecretSantaRowButton = ({ className, ...props }: ButtonProps) => (
  <Button variant="secondary" className={cn('max-sm:w-full', className)} {...props} />
);

type SecretSantaRowLeadProps = {
  visual: ReactNode;
  eyebrow: string;
  title: string;
  subtitle?: string;
  withGiftBadge?: boolean;
  className?: string;
};

export const SecretSantaRowLead = ({
  visual,
  eyebrow,
  title,
  subtitle,
  withGiftBadge = true,
  className,
}: SecretSantaRowLeadProps) => (
  <div className={cn('flex min-w-0 flex-[1_1_220px] items-center gap-3.5', className)}>
    <div className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success md:size-14 [&>svg]:size-6">
      {visual}
      {withGiftBadge && (
        <span
          aria-hidden
          className="absolute -right-1.5 -bottom-1.5 flex size-6 animate-[santa-wiggle_4s_ease-in-out_infinite] items-center justify-center rounded-full border-2 border-card bg-success text-success-foreground"
        >
          <Gift className="size-3" />
        </span>
      )}
    </div>
    <div className="min-w-0">
      <p className="font-medium text-success text-xs">{eyebrow}</p>
      <p className="wrap-anywhere font-heading font-semibold text-lg leading-snug md:text-xl">{title}</p>
      {subtitle && <p className="text-muted-foreground text-sm leading-normal">{subtitle}</p>}
    </div>
  </div>
);
