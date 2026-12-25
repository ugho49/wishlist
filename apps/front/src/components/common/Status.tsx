import { cn } from '../../utils/cn';

const COLORS = {
  primary: 'bg-primary',
  secondary: 'bg-muted-foreground',
  success: 'bg-success',
  error: 'bg-destructive',
  info: 'bg-info',
  warning: 'bg-warning',
} as const;

export type StatusProps = {
  color?: keyof typeof COLORS;
  text?: string;
};

export const Status = ({ color = 'primary', text }: StatusProps) => (
  <span className="inline-flex items-center gap-2">
    <span className={cn('size-2.5 shrink-0 rounded-full', COLORS[color])} />
    {text}
  </span>
);
