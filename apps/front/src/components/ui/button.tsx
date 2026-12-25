import type { VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cva } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import { Slot } from 'radix-ui';

import { cn } from '../../utils/cn';

export const buttonVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium no-underline transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-[1.15em] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** The main action of the screen. */
        primary: 'bg-primary text-primary-foreground hover:bg-primary-hover hover:shadow-soft',
        /** A soft filled action next to the main one. */
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
        outline: 'border border-primary/35 bg-card text-primary hover:border-primary/60 hover:bg-accent',
        ghost: 'text-primary hover:bg-accent',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        'destructive-outline': 'border border-destructive/40 bg-card text-destructive hover:bg-destructive-soft',
        'destructive-ghost': 'text-destructive hover:bg-destructive-soft',
        /** The sparkle: one celebration or upsell per screen at most. */
        gold: 'bg-gold text-[#3b2900] hover:bg-gold/90 hover:shadow-soft',
        link: 'h-auto rounded-sm p-0 text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-6 text-base',
        icon: 'size-11 rounded-full text-lg',
        'icon-sm': 'size-9 rounded-full text-base',
      },
      fullWidth: { true: 'w-full' },
    },
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Gives the look to the child instead: `<Button asChild><Link to="/">…</Link></Button>`. */
    asChild?: boolean;
    /** Shows a spinner in place of the first icon, and ignores the taps. The button keeps the focus. */
    loading?: boolean;
  };

/** Icons go in the children: `<Button><Save /> Enregistrer</Button>`. */
export const Button = ({
  className,
  variant,
  size,
  fullWidth,
  asChild = false,
  loading = false,
  disabled,
  type = 'button',
  onClick,
  children,
  ...props
}: ButtonProps) => {
  const classes = cn(buttonVariants({ variant, size, fullWidth }), className);

  if (asChild) {
    return (
      <Slot.Root className={classes} aria-disabled={disabled || undefined} onClick={onClick} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type={type}
      className={cn(classes, loading && '[&>svg:not([data-spinner])]:hidden')}
      disabled={disabled}
      // Not `disabled`, which would send the focus back to the top of the page
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      // Also stops a second submit, with Enter in a field
      onClick={loading ? event => event.preventDefault() : onClick}
      {...props}
    >
      {loading ? <LoaderCircle data-spinner className="animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
};
