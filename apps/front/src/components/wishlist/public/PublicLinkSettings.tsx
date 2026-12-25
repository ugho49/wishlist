import type { DetailedWishlist } from '../wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type UpdateWishlistInput,
  useSetWishlistPublicMutation,
  useUpdateWishlistMutation,
  useWishlistPageQuery,
} from '../../../gql';
import { useSettle } from '../../../hooks/useSettle';
import { Card } from '../../common/Card';
import { ShareLink } from '../../common/ShareLink';
import { ChoiceLabel, Switch } from '../../ui/choice';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { TextField } from '../../ui/field';
import { OccasionPicker } from './OccasionPicker';
import { publicWishlistShareText, publicWishlistUrl } from './public-wishlist-link';
import { OCCASIONS } from './wishlist-occasion';

/** Opens or closes the public link of a list, and says what the list is for. Each change is saved at once. */
export const PublicLinkSettings = ({ wishlist }: { wishlist: DetailedWishlist }) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const [confirmClose, setConfirmClose] = useState(false);
  const [date, setDate] = useState(wishlist.occasionDate ?? '');
  const { mutateAsync: setPublicMutation, isPending: isSwitching } = useSetWishlistPublicMutation();
  const { mutateAsync: updateMutation } = useUpdateWishlistMutation();

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: useWishlistPageQuery.getKey({ wishlistId: wishlist.id }) });

  const setPublic = async (isPublic: boolean) => {
    setConfirmClose(false);
    const saved = await settle(setPublicMutation({ id: wishlist.id, isPublic }), {
      success: isPublic ? 'Le lien est ouvert' : 'Le lien est fermé',
    });
    if (!saved) return;

    void refresh();
  };

  const update = async (changes: UpdateWishlistInput) => {
    const updated = await settle(updateMutation({ id: wishlist.id, input: changes }));
    if (updated) void refresh();
  };

  return (
    <Card asChild className="flex flex-col gap-4">
      <section>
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
    </Card>
  );
};
