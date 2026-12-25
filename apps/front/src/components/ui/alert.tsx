import type { ComponentProps, ReactNode } from 'react';

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

import { cn } from '../../utils/cn';

const SEVERITIES = {
  error: { className: 'bg-destructive-soft [&>svg]:text-destructive', icon: CircleAlert },
  warning: { className: 'bg-warning-soft [&>svg]:text-warning', icon: TriangleAlert },
  info: { className: 'bg-info-soft [&>svg]:text-info', icon: Info },
  success: { className: 'bg-success-soft [&>svg]:text-success', icon: CircleCheck },
} as const;

export type AlertProps = Omit<ComponentProps<'div'>, 'title'> & {
  severity?: keyof typeof SEVERITIES;
  title?: ReactNode;
  /** Replaces the icon of the severity; `null` for none. */
  icon?: ReactNode;
  action?: ReactNode;
  onClose?: () => void;
};

export const Alert = ({
  severity = 'info',
  title,
  icon,
  action,
  onClose,
  className,
  children,
  ...props
}: AlertProps) => {
  const { className: severityClassName, icon: SeverityIcon } = SEVERITIES[severity];

  return (
    <div
      role="alert"
      className={cn(
        'flex w-full items-start gap-3 rounded-2xl px-4 py-3 text-foreground text-sm leading-relaxed [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0',
        severityClassName,
        className,
      )}
      {...props}
    >
      {icon === undefined ? <SeverityIcon aria-hidden /> : icon}
      <div className="min-w-0 flex-1">
        {title ? <p className="mb-0.5 font-semibold">{title}</p> : null}
        {children}
      </div>
      {action}
      {onClose ? (
        <button
          type="button"
          aria-label="Fermer"
          onClick={onClose}
          className="-my-1 -mr-2 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/5"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
};
