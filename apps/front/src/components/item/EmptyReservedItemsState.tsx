import { EmptyState } from '../common/EmptyState';

export type EmptyReservedItemsStateProps = {
  title: string;
  subtitle: string;
  className?: string;
};

export const EmptyReservedItemsState = ({ title, subtitle, className }: EmptyReservedItemsStateProps) => (
  <EmptyState genieVariant="hello" className={className} title={title} subtitle={subtitle} />
);
