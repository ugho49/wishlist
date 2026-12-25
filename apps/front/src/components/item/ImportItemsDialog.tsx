import type { ItemId, WishlistId } from '@wishlist/common';
import type { WishlistItem } from '../wishlist/wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { useSettle } from '@wishlist/front-hooks';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import { useImportableItemsQuery, useImportItemsMutation, useWishlistPageQuery } from '../../gql';
import { Rating } from '../common/Rating';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/choice';
import { Dialog } from '../ui/dialog';
import { ItemPicture } from './ItemPicture';

export interface ImportItemsDialogProps {
  open: boolean;
  wishlistId: WishlistId;
  importableItems: WishlistItem[];
  onClose: () => void;
  onComplete: () => void;
}

export const ImportItemsDialog = ({
  open,
  wishlistId,
  onClose,
  onComplete,
  importableItems,
}: ImportItemsDialogProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const [selectedItemIds, setSelectedItemIds] = useState<Set<ItemId>>(new Set());

  const { mutateAsync: importItemsMutation, isPending: isLoading } = useImportItemsMutation();

  const importItems = async () => {
    const plural = selectedItemIds.size > 1 ? 's' : '';
    const imported = await settle(
      importItemsMutation({ input: { wishlistId, sourceItemIds: Array.from(selectedItemIds) } }),
      { success: `${selectedItemIds.size} souhait${plural} importé${plural} avec succès` },
    );
    if (!imported) return;

    void queryClient.invalidateQueries({ queryKey: useWishlistPageQuery.getKey({ wishlistId }) });
    void queryClient.invalidateQueries({ queryKey: useImportableItemsQuery.getKey({ wishlistId }) });
    setSelectedItemIds(new Set());
    onComplete();
  };

  const toggleItemSelection = (itemId: ItemId) => {
    setSelectedItemIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedItemIds(new Set(importableItems.map(item => item.id)));
  };

  const deselectAll = () => {
    setSelectedItemIds(new Set());
  };

  const handleImport = async () => {
    if (selectedItemIds.size === 0) {
      onClose();
      onComplete();
      return;
    }
    await importItems();
  };

  const handleSkip = () => {
    onClose();
    onComplete();
  };

  const allSelected = selectedItemIds.size === importableItems.length;

  return (
    <Dialog
      open={open}
      onClose={handleSkip}
      size="lg"
      mobile="fullscreen"
      title="Importer des souhaits"
      description={
        <>
          Vous avez <strong>{importableItems.length}</strong> souhait{importableItems.length > 1 ? 's' : ''} dans vos
          anciennes listes. Choisissez ceux qui vous feraient encore plaisir, sauf ceux que vous avez déjà reçus.
        </>
      }
      footer={
        <>
          <Button variant="ghost" onClick={handleSkip}>
            Ignorer
          </Button>
          <Button onClick={handleImport} disabled={selectedItemIds.size === 0} loading={isLoading}>
            <Plus />
            {selectedItemIds.size > 0
              ? `Importer ${selectedItemIds.size} souhait${selectedItemIds.size > 1 ? 's' : ''}`
              : 'Importer'}
          </Button>
        </>
      }
    >
      <Button variant="ghost" className="-ml-3 mb-1 h-10 px-3" onClick={allSelected ? deselectAll : selectAll}>
        {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
      </Button>

      <ul className="grid gap-3 md:grid-cols-2">
        {importableItems
          .toSorted((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map(item => (
            <li key={item.id} className="min-w-0">
              {/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside */}
              <label className="flex h-full cursor-pointer items-center gap-3 rounded-2xl border bg-card p-2.5 pr-4 transition-colors hover:border-primary/40 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5">
                <ItemPicture src={item.pictureUrl} className="size-20 rounded-xl" />
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wrap-anywhere line-clamp-2 font-medium text-sm underline decoration-primary/30 underline-offset-4 hover:text-primary"
                    >
                      {item.name}
                    </a>
                  ) : (
                    <span className="wrap-anywhere line-clamp-2 font-medium text-sm">{item.name}</span>
                  )}
                  {item.description && (
                    <span className="wrap-anywhere line-clamp-2 text-muted-foreground text-xs">{item.description}</span>
                  )}
                  {item.score ? <Rating value={item.score} size="small" readOnly /> : null}
                </span>
                <Checkbox
                  aria-label={item.name}
                  checked={selectedItemIds.has(item.id)}
                  onCheckedChange={() => toggleItemSelection(item.id)}
                />
              </label>
            </li>
          ))}
      </ul>
    </Dialog>
  );
};
