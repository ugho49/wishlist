import type { ComponentProps, ReactNode } from 'react';

import { useId } from 'react';

import { cn, hasContent } from '../../utils/cn';
import { Input, Textarea } from './input';

export type LabelProps = ComponentProps<'label'> & { required?: boolean };

export const Label = ({ className, required = false, children, ...props }: LabelProps) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: the control comes from htmlFor or the children
  <label className={cn('flex items-center gap-1 font-medium text-foreground text-sm', className)} {...props}>
    {children}
    {required ? (
      <span aria-hidden className="text-destructive">
        *
      </span>
    ) : null}
  </label>
);

type FieldFrameProps = {
  label?: ReactNode;
  helperText?: ReactNode;
  /** Red border and helper text. */
  error?: boolean;
  /** Classes of the wrapper; `inputClassName` for the control. */
  className?: string;
  inputClassName?: string;
};

export const FieldHelper = ({ id, error, children }: { id?: string; error?: boolean; children: ReactNode }) => (
  <div id={id} className={cn('text-muted-foreground text-xs', error && 'text-destructive')}>
    {children}
  </div>
);

export type TextFieldProps = Omit<ComponentProps<'input'>, 'className'> &
  FieldFrameProps & {
    startAdornment?: ReactNode;
    endAdornment?: ReactNode;
  };

/** Label, input and helper or error text. `ref` and the other props go to the `<input>`. */
export const TextField = ({
  label,
  helperText,
  error = false,
  className,
  inputClassName,
  startAdornment,
  endAdornment,
  id: givenId,
  required,
  ...props
}: TextFieldProps) => {
  const generatedId = useId();
  const id = givenId ?? generatedId;
  const helperId = `${id}-helper`;

  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-1.5', className)}>
      {label ? (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      ) : null}
      <div className="relative">
        {startAdornment ? (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted-foreground [&_svg]:size-4.5">
            {startAdornment}
          </span>
        ) : null}
        <Input
          id={id}
          required={required}
          aria-invalid={error || undefined}
          aria-describedby={helperText ? helperId : undefined}
          className={cn(Boolean(startAdornment) && 'pl-10.5', Boolean(endAdornment) && 'pr-11', inputClassName)}
          {...props}
        />
        {endAdornment ? (
          <span className="absolute inset-y-0 right-1.5 flex items-center text-muted-foreground [&_svg]:size-4.5">
            {endAdornment}
          </span>
        ) : null}
      </div>
      {hasContent(helperText) ? (
        <FieldHelper id={helperId} error={error}>
          {helperText}
        </FieldHelper>
      ) : null}
    </div>
  );
};

export type TextareaFieldProps = Omit<ComponentProps<'textarea'>, 'className'> & FieldFrameProps;

/** Same as `TextField`, on several lines; the height follows the text. */
export const TextareaField = ({
  label,
  helperText,
  error = false,
  className,
  inputClassName,
  id: givenId,
  required,
  ...props
}: TextareaFieldProps) => {
  const generatedId = useId();
  const id = givenId ?? generatedId;
  const helperId = `${id}-helper`;

  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-1.5', className)}>
      {label ? (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      ) : null}
      <Textarea
        id={id}
        required={required}
        aria-invalid={error || undefined}
        aria-describedby={helperText ? helperId : undefined}
        className={inputClassName}
        {...props}
      />
      {hasContent(helperText) ? (
        <FieldHelper id={helperId} error={error}>
          {helperText}
        </FieldHelper>
      ) : null}
    </div>
  );
};
