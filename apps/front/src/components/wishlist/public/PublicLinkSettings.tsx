import type { DetailedWishlist } from '../wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { match } from 'ts-pattern';

import {
  rejectionMessage,
  rejectionPattern,
  type UpdateWishlistInput,
  useSetWishlistPublicMutation,
  useUpdateWishlistMutation,
} from '../../../gql';
import { useToast } from '../../../hooks/useToast';
import { ShareLink } from '../../common/ShareLink';
import { ChoiceLabel, Switch } from '../../ui/choice';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { TextField } from '../../ui/field';
import { OccasionPicker } from './OccasionPicker';
import { publicWishlistShareText, publicWishlistUrl } from './public-wishlist-link';
import { OCCASIONS } from './wishlist-occasion';

/** Opens or closes the public link of a list, and says what the list is for. Each change is saved at once. */
export const PublicLinkSettings = ({ wishlist }: { wishlist: DetailedWishlist }) => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [confirmClose, setConfirmClose] = useState(false);
  const [date, setDate] = useState(wishlist.occasionDate ?? '');
  const onError = () => addToast({ message: "Une erreur s'est produite", variant: 'error' });
  const { mutateAsync: setPublicMutation, isPending: isSwitching } = useSetWishlistPublicMutation({ onError });
  const { mutateAsync: updateMutation } = useUpdateWishlistMutation({ onError });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['WishlistPage', { wishlistId: wishlist.id }] });

  const setPublic = async (isPublic: boolean) => {
    setConfirmClose(false);
    const res = await setPublicMutation({ id: wishlist.id, isPublic });
    match(res.setWishlistPublic)
      .with({ __typename: 'Wishlist' }, () => {
        addToast({ message: isPublic ? 'Le lien est ouvert' : 'Le lien est fermé', variant: 'info' });
        void refresh();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const update = async (changes: Pick<UpdateWishlistInput, 'occasion' | 'occasionDate'>) => {
    const res = await updateMutation({
      id: wishlist.id,
      input: { title: wishlist.title, description: wishlist.description ?? undefined, ...changes },
    });
    match(res.updateWishlist)
      .with({ __typename: 'VoidOutput' }, () => void refresh())
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-6">
      <div>
        <ChoiceLabel
          control={
            <Switch
              checked={wishlist.isPublic}
              disabled={isSwitching}
              onCheckedChange={checked => (checked ? void setPublic(true) : setConfirmClose(true))}
            />
          }
        >
          <span className="font-semibold">Partager par un lien</span>
        </ChoiceLabel>
        <p className="text-muted-foreground text-sm">
          Toute personne qui a le lien voit la liste, sans compte. Il en faut un pour réserver un cadeau.
        </p>
      </div>

      {wishlist.isPublic && wishlist.publicToken ? (
        <>
          <ShareLink url={publicWishlistUrl(wishlist.publicToken)} text={publicWishlistShareText(wishlist.title)} />
          <div className="flex flex-col gap-2">
            <h3 className="font-medium text-sm">Occasion</h3>
            <OccasionPicker
              value={wishlist.occasion ?? undefined}
              onChange={occasion => void update({ occasion })}
              aria-label="Occasion"
            />
          </div>
          <TextField
            type="date"
            label={`${wishlist.occasion ? OCCASIONS[wishlist.occasion].dateLabel : 'Date'} (facultatif)`}
            value={date}
            onChange={event => setDate(event.target.value)}
            // Typing a date goes through incomplete ones: saved when leaving the field
            onBlur={() => date !== (wishlist.occasionDate ?? '') && void update({ occasionDate: date || null })}
          />
        </>
      ) : null}

      <ConfirmDialog
        open={confirmClose}
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => void setPublic(false)}
        title="Fermer le lien ?"
        text={
          wishlist.events.length > 0
            ? 'Seuls les participants de vos évènements verront encore la liste. Le même lien remarchera si vous le rouvrez.'
            : "Cette liste n'est dans aucun évènement : vous serez seul à la voir. Le même lien remarchera si vous le rouvrez."
        }
        confirmLabel="Fermer le lien"
      />
    </section>
  );
};
