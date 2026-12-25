import type { KeyboardEvent, ReactNode } from 'react';

import { Command } from 'cmdk';
import { ChevronDown, LoaderCircle } from 'lucide-react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { Fragment, useId, useRef, useState } from 'react';

import { cn, hasContent } from '../../utils/cn';
import { FieldHelper, Label } from './field';
import { inputClasses } from './input';

export type ComboboxProps<T> = {
  options: T[];
  getOptionKey: (option: T) => string;
  renderOption: (option: T) => ReactNode;
  onSelect: (option: T) => void;
  inputValue: string;
  onInputChange: (value: string) => void;
  getOptionDisabled?: (option: T) => boolean;
  /** Consecutive options with the same group are shown under its title. */
  groupBy?: (option: T) => string;
  loading?: boolean;
  /** Shown when there is no option. */
  emptyText?: ReactNode;
  label?: string;
  placeholder?: string;
  helperText?: ReactNode;
  error?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Several picks in a row: the list stays open. */
  keepOpenOnSelect?: boolean;
  className?: string;
};

const groupOptions = <T,>(options: T[], groupBy?: (option: T) => string) => {
  const groups: { title: string | undefined; options: T[] }[] = [];
  for (const option of options) {
    const title = groupBy?.(option);
    const last = groups.at(-1);
    if (last && last.title === title) last.options.push(option);
    else groups.push({ title, options: [option] });
  }
  return groups;
};

/** Search field with a list of options. The caller filters `options` from `inputValue`. */
export const Combobox = <T,>({
  options,
  getOptionKey,
  renderOption,
  onSelect,
  inputValue,
  onInputChange,
  getOptionDisabled,
  groupBy,
  loading = false,
  emptyText = 'Aucun résultat',
  label,
  placeholder,
  helperText,
  error = false,
  disabled,
  autoFocus,
  keepOpenOnSelect = false,
  className,
}: ComboboxProps<T>) => {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const helperId = useId();

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      // Closes the list, not the dialog around it
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'ArrowDown') {
      setOpen(true);
    }
  };

  const resultsStatus = () => {
    if (!open || loading) return null;
    if (options.length === 0) return emptyText;
    return `${options.length} résultat${options.length > 1 ? 's' : ''}`;
  };

  return (
    // `label` names the field: cmdk gives the input its own id, that `htmlFor` could not reach
    <Command
      shouldFilter={false}
      label={label ?? placeholder}
      className={cn('flex w-full min-w-0 flex-col gap-1.5', className)}
    >
      {label ? (
        <Label aria-hidden onClick={() => inputRef.current?.focus()}>
          {label}
        </Label>
      ) : null}
      <p role="status" className="sr-only">
        {resultsStatus()}
      </p>
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Anchor className="relative">
          <Command.Input
            ref={inputRef}
            value={inputValue}
            onValueChange={value => {
              onInputChange(value);
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            onBlur={() => setOpen(false)}
            placeholder={placeholder}
            disabled={disabled}
            autoFocus={autoFocus}
            aria-invalid={error || undefined}
            aria-describedby={hasContent(helperText) ? helperId : undefined}
            className={cn(inputClasses, 'h-11 pr-10')}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-muted-foreground">
            {loading && open ? <LoaderCircle className="size-4 animate-spin" /> : <ChevronDown className="size-4" />}
          </span>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Content
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={event => event.preventDefault()}
          onCloseAutoFocus={event => event.preventDefault()}
          onInteractOutside={event => {
            if (inputRef.current?.contains(event.target as Node)) event.preventDefault();
          }}
          // Keeps the focus in the field while an option is tapped
          onMouseDown={event => event.preventDefault()}
          className="z-60 w-(--radix-popover-trigger-width) overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lifted"
        >
          <Command.List className="max-h-[min(18rem,var(--radix-popover-content-available-height))] overflow-y-auto overscroll-contain p-1.5">
            {options.length === 0 ? (
              <p className="px-3 py-4 text-center text-muted-foreground text-sm">
                {loading ? 'Chargement...' : emptyText}
              </p>
            ) : null}
            {groupOptions(options, groupBy).map(group => (
              <Fragment key={group.title ?? 'options'}>
                {group.title ? (
                  <p className="px-3 pt-2 pb-1 font-medium text-muted-foreground text-xs">{group.title}</p>
                ) : null}
                {group.options.map(option => (
                  <Command.Item
                    key={getOptionKey(option)}
                    value={getOptionKey(option)}
                    disabled={getOptionDisabled?.(option)}
                    onSelect={() => {
                      onSelect(option);
                      if (!keepOpenOnSelect) setOpen(false);
                    }}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm data-[disabled=true]:pointer-events-none data-[selected=true]:bg-accent data-[disabled=true]:opacity-50 data-[selected=true]:ring-1 data-[selected=true]:ring-ring data-[selected=true]:ring-inset"
                  >
                    {renderOption(option)}
                  </Command.Item>
                ))}
              </Fragment>
            ))}
          </Command.List>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Root>
      {hasContent(helperText) ? (
        <FieldHelper id={helperId} error={error}>
          {helperText}
        </FieldHelper>
      ) : null}
    </Command>
  );
};
