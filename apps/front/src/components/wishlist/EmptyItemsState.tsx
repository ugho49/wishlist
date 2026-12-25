import { Plus } from 'lucide-react';

import { EmptyState } from '../common/EmptyState';
import { Button } from '../ui/button';
import { ImportItemsButton } from './ImportItemsButton';

export type EmptyItemsStateProps = {
  onAddItem: () => void;
  isOwner: boolean;
  /** The list of a Secret Santa made on its own. */
  forSecretSanta?: boolean;
  hasImportableItems: boolean;
  onImportItems: () => void;
  className?: string;
};

const subtitleFor = ({
  isOwner,
  forSecretSanta,
  hasImportableItems,
}: Pick<EmptyItemsStateProps, 'isOwner' | 'forSecretSanta' | 'hasImportableItems'>) => {
  if (!isOwner) return 'Cette liste ne contient aucun souhait. Vous pouvez suggérer un souhait !';
  if (forSecretSanta) return 'Quelques idées suffisent : la personne qui tire votre nom y choisit votre cadeau.';
  if (hasImportableItems) return "Commencez par importer d'anciens souhaits ou ajoutez-en de nouveaux !";
  return 'Ajoutez votre premier souhait à cette liste et partagez vos envies !';
};

export const EmptyItemsState = ({
  onAddItem,
  isOwner,
  forSecretSanta = false,
  hasImportableItems,
  onImportItems,
  className = 'md:mt-10',
}: EmptyItemsStateProps) => (
  <EmptyState
    genieVariant="wishlist"
    className={className}
    title="Aucun souhait pour le moment"
    subtitle={subtitleFor({ isOwner, forSecretSanta, hasImportableItems })}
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
