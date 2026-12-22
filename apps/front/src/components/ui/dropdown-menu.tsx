import type { ComponentProps } from 'react';

import { DropdownMenu as MenuPrimitive } from 'radix-ui';

import { cn } from '../../utils/cn';

export const DropdownMenu = MenuPrimitive.Root;
/** Wrap a `Button`: `<DropdownMenuTrigger asChild><Button …/></DropdownMenuTrigger>`. */
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuGroup = MenuPrimitive.Group;
export const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup;

export const menuItemClasses =
  "relative flex min-h-10 cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground [&_svg:not([class*='size-'])]:size-4.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

export const DropdownMenuContent = ({
  className,
  sideOffset = 6,
  align = 'end',
  ...props
}: ComponentProps<typeof MenuPrimitive.Content>) => (
  <MenuPrimitive.Portal>
    <MenuPrimitive.Content
      sideOffset={sideOffset}
      align={align}
      collisionPadding={12}
      className={cn(
        'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-52 origin-(--radix-dropdown-menu-content-transform-origin) overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-lifted data-[state=closed]:animate-out data-[state=open]:animate-in',
        className,
      )}
      {...props}
    />
  </MenuPrimitive.Portal>
);

export const DropdownMenuItem = ({
  className,
  destructive = false,
  ...props
}: ComponentProps<typeof MenuPrimitive.Item> & { destructive?: boolean }) => (
  <MenuPrimitive.Item
    className={cn(
      menuItemClasses,
      destructive &&
        'text-destructive data-[highlighted]:bg-destructive-soft data-[highlighted]:text-destructive [&_svg]:text-destructive',
      className,
    )}
    {...props}
  />
);

export const DropdownMenuRadioItem = ({ className, ...props }: ComponentProps<typeof MenuPrimitive.RadioItem>) => (
  <MenuPrimitive.RadioItem
    className={cn(menuItemClasses, 'data-[state=checked]:bg-accent data-[state=checked]:font-medium', className)}
    {...props}
  />
);

export const DropdownMenuLabel = ({ className, ...props }: ComponentProps<typeof MenuPrimitive.Label>) => (
  <MenuPrimitive.Label className={cn('px-3 py-1.5 font-medium text-muted-foreground text-xs', className)} {...props} />
);

export const DropdownMenuSeparator = ({ className, ...props }: ComponentProps<typeof MenuPrimitive.Separator>) => (
  <MenuPrimitive.Separator className={cn('mx-1 my-1.5 h-px bg-border', className)} {...props} />
);
