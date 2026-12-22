import { Plus } from 'lucide-react';

import { EmptyState } from '../common/EmptyState';
import { Button } from '../ui/button';

export type EmptyEventsStateProps = {
  onAddEventClick: () => void;
  className?: string;
};

export const EmptyEventsState = ({ onAddEventClick, className }: EmptyEventsStateProps) => (
  <EmptyState
    genieVariant="calendar"
    className={className}
    title="Aucun événement pour le moment"
    subtitle="Créez votre premier événement pour commencer à organiser vos échanges de cadeaux et listes de souhaits !"
    actions={
      <Button size="lg" onClick={onAddEventClick}>
        <Plus aria-hidden />
        Créer un événement
      </Button>
    }
  />
);
