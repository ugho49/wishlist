import { Plus } from 'lucide-react';

import { EmptyState } from '../common/EmptyState';
import { Button } from '../ui/button';

export type EmptyListsStateProps = {
  title: string;
  subtitle: string;
  className?: string;
  onAddListClick: () => void;
};

export const EmptyListsState = ({ title, subtitle, onAddListClick, className }: EmptyListsStateProps) => (
  <EmptyState
    genieVariant="wishlist"
    className={className}
    title={title}
    subtitle={subtitle}
    actions={
      <Button size="lg" onClick={onAddListClick}>
        <Plus /> Ajouter ma liste
      </Button>
    }
  />
);
