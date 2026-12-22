import { Plus } from 'lucide-react';

import { EmptyState } from '../common/EmptyState';
import { Button } from '../ui/button';
import { ImportItemsButton } from './ImportItemsButton';

export type EmptyItemsStateProps = {
  onAddItem: () => void;
  isOwner: boolean;
  hasImportableItems: boolean;
  onImportItems: () => void;
  className?: string;
};

const subtitleFor = (isOwner: boolean, hasImportableItems: boolean) => {
  if (!isOwner) return 'Cette liste ne contient aucun souhait. Vous pouvez suggérer un souhait !';
  if (hasImportableItems) return "Commencez par importer d'anciens souhaits ou ajoutez-en de nouveaux !";
  return 'Ajoutez votre premier souhait à cette liste et partagez vos envies !';
};

export const EmptyItemsState = ({
  onAddItem,
  isOwner,
  hasImportableItems,
  onImportItems,
  className = 'md:mt-10',
}: EmptyItemsStateProps) => (
  <EmptyState
    genieVariant="wishlist"
    className={className}
    title="Aucun souhait pour le moment"
    subtitle={subtitleFor(isOwner, hasImportableItems)}
    actions={
      <>
        {isOwner && hasImportableItems ? (
          <ImportItemsButton onClick={onImportItems} size="lg">
            Importer d'anciens souhaits
          </ImportItemsButton>
        ) : null}
        <Button size="lg" onClick={onAddItem}>
          <Plus /> {isOwner ? 'Ajouter un souhait' : 'Suggérer un souhait'}
        </Button>
      </>
    }
  />
);
