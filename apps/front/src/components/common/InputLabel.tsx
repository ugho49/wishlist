import { cn } from '../../utils/cn';
import { Label, type LabelProps } from '../ui/field';

export type InputLabelProps = LabelProps;

/** Label of a control that has none of its own (rating, emoji, picker…). */
export const InputLabel = ({ className, ...props }: InputLabelProps) => (
  <Label className={cn('mb-1.5', className)} {...props} />
);
