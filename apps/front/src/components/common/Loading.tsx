import { cn } from '../../utils/cn';
import { Genie } from './Genie';

export type LoadingProps = { className?: string };

export const Loading = ({ className }: LoadingProps) => (
  <div
    role="progressbar"
    aria-label="Chargement"
    className={cn('relative mx-auto my-24 grid size-22 place-items-center', className)}
  >
    <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-secondary border-t-primary" />
    <Genie size={54} floating />
  </div>
);
