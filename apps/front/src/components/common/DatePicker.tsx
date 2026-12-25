import type { ReactNode, Ref } from 'react';
import type { Matcher } from 'react-day-picker';

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { fr } from 'react-day-picker/locale';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useReturnFocus } from '../../hooks/useReturnFocus';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { TextField } from '../ui/field';
import { Popover, PopoverAnchor, PopoverContent } from '../ui/popover';

export type WishlistDatePickerProps = {
  value: DateTime | null;
  minDate?: DateTime;
  onChange: (date: DateTime | null) => void;
  inputRef?: Ref<HTMLInputElement>;
  format?: string;
  label?: ReactNode;
  /** Month shown when there is no value yet. */
  referenceDate?: DateTime;
  disabled?: boolean;
  required?: boolean;
  disablePast?: boolean;
  disableFuture?: boolean;
  placeholder?: string;
  error?: boolean;
  helperText?: ReactNode;
  className?: string;
};

const OLDEST_AGE_YEARS = 110;
const FURTHEST_YEARS = 15;

const NAV_BUTTON_CLASSES =
  'flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground aria-disabled:opacity-30';

const CALENDAR_CLASSES = {
  months: 'relative',
  month: 'flex flex-col gap-3',
  nav: 'absolute inset-x-0 top-0 z-10 flex h-10 items-center justify-between pointer-events-none *:pointer-events-auto',
  button_previous: NAV_BUTTON_CLASSES,
  button_next: NAV_BUTTON_CLASSES,
  month_caption: 'flex h-10 items-center justify-center px-10',
  dropdowns: 'flex items-center gap-1 font-medium text-sm',
  dropdown_root:
    'relative flex h-9 items-center gap-1 rounded-lg px-2 capitalize hover:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-ring',
  dropdown: 'absolute inset-0 cursor-pointer bg-popover text-base text-popover-foreground opacity-0',
  caption_label: 'flex items-center gap-1',
  month_grid: 'w-full border-collapse',
  weekday: 'h-9 w-[14.28%] font-medium text-muted-foreground text-xs',
  day: 'p-0.5 text-center',
  day_button:
    'mx-auto flex size-10 items-center justify-center rounded-full text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
  today: '[&>button]:font-bold [&>button]:text-primary',
  selected:
    '[&>button]:bg-primary [&>button]:font-semibold [&>button]:text-primary-foreground [&>button]:hover:bg-primary-hover',
  outside: 'opacity-40',
  disabled: 'opacity-30 [&>button]:pointer-events-none',
};

const Chevron = ({ orientation }: { orientation?: 'up' | 'down' | 'left' | 'right' }) => {
  if (orientation === 'left') return <ChevronLeft className="size-5" />;
  if (orientation === 'right') return <ChevronRight className="size-5" />;
  return <ChevronDown className="size-4 text-muted-foreground" />;
};

/** The calendar opens under the field, or in a sheet on phones. */
export const WishlistDatePicker = ({
  required,
  value,
  minDate,
  inputRef,
  format = 'dd/MM/yyyy',
  label,
  referenceDate,
  disabled,
  onChange,
  disablePast = false,
  disableFuture = false,
  placeholder = 'Sélectionner une date',
  error,
  helperText,
  className,
}: WishlistDatePickerProps) => {
  const [open, setOpen] = useState(false);
  const isDesktop = useBreakpoint('sm');
  const returnFocus = useReturnFocus(open);

  const now = DateTime.now();
  const earliest = minDate ?? (disablePast ? now : undefined);
  const latest = disableFuture ? now : undefined;
  const disabledDays: Matcher[] = [];
  if (earliest) disabledDays.push({ before: earliest.toJSDate() });
  if (latest) disabledDays.push({ after: latest.toJSDate() });

  const calendar = (
    <DayPicker
      mode="single"
      locale={fr}
      captionLayout="dropdown"
      fixedWeeks
      startMonth={(earliest ?? now.minus({ years: OLDEST_AGE_YEARS })).toJSDate()}
      endMonth={(latest ?? now.plus({ years: FURTHEST_YEARS })).toJSDate()}
      defaultMonth={(value ?? referenceDate ?? earliest ?? now).toJSDate()}
      selected={value?.toJSDate()}
      onSelect={day => {
        // Another tap on the selected day gives no day: keep it
        if (day) onChange(DateTime.fromJSDate(day));
        setOpen(false);
      }}
      disabled={disabledDays}
      classNames={CALENDAR_CLASSES}
      components={{ Chevron }}
    />
  );

  const field = (
    <TextField
      ref={inputRef}
      label={label}
      required={required}
      disabled={disabled}
      error={error}
      helperText={helperText}
      readOnly
      placeholder={placeholder}
      value={value ? value.toFormat(format) : ''}
      onClick={() => setOpen(true)}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setOpen(true);
        }
      }}
      className={className}
      inputClassName="cursor-pointer"
      endAdornment={<CalendarDays className="pointer-events-none mr-2" />}
    />
  );

  if (!isDesktop) {
    return (
      <>
        {field}
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title={label ?? placeholder}
          footer={
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
          }
        >
          {calendar}
        </Dialog>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="w-full">{field}</div>
      </PopoverAnchor>
      <PopoverContent align="start" onCloseAutoFocus={returnFocus} className="z-60 w-84 p-3">
        {calendar}
      </PopoverContent>
    </Popover>
  );
};
