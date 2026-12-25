import type { ReactNode } from 'react';

import { Check, ChevronDown } from 'lucide-react';
import { Select as SelectPrimitive } from 'radix-ui';
import { useId } from 'react';

import { cn } from '../../utils/cn';
import { FieldHelper, Label } from './field';
import { inputClasses } from './input';

export type SelectOption<T extends string> = { value: T; label: ReactNode; disabled?: boolean };

export type SelectFieldProps<T extends string> = {
  value: T | undefined;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  label?: ReactNode;
  'aria-label'?: string;
  placeholder?: string;
  helperText?: ReactNode;
  error?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  triggerClassName?: string;
};

export const SelectField = <T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder,
  helperText,
  error = false,
  disabled,
  required,
  className,
  triggerClassName,
  ...props
}: SelectFieldProps<T>) => {
  const id = useId();

  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-1.5', className)}>
      {label ? (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      ) : null}
      <SelectPrimitive.Root value={value ?? ''} onValueChange={next => onChange(next as T)} disabled={disabled}>
        <SelectPrimitive.Trigger
          id={id}
          aria-invalid={error || undefined}
          aria-label={props['aria-label']}
          className={cn(
            inputClasses,
            'flex h-11 cursor-pointer items-center justify-between gap-2 text-left data-[placeholder]:text-muted-foreground',
            triggerClassName,
          )}
        >
          <span className="truncate">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
          <SelectPrimitive.Icon>
            <ChevronDown className="size-4 text-muted-foreground" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className="data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 z-60 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lifted data-[state=open]:animate-in"
          >
            <SelectPrimitive.Viewport className="p-1.5">
              {options.map(option => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="relative flex min-h-10 cursor-pointer select-none items-center rounded-lg py-2 pr-9 pl-3 text-sm outline-none data-[disabled]:pointer-events-none data-[highlighted]:bg-accent data-[state=checked]:font-medium data-[disabled]:opacity-50"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute right-3">
                    <Check className="size-4 text-primary" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {helperText ? <FieldHelper error={error}>{helperText}</FieldHelper> : null}
    </div>
  );
};
