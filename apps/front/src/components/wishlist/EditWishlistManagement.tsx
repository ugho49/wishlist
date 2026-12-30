import type { UserId } from '@wishlist/common';
import type { DetailedWishlist } from './wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { UserMinus } from 'lucide-react';

import { useAddWishlistCoOwnerMutation, useRemoveWishlistCoOwnerMutation, useWishlistPageQuery } from '../../gql';
import { useMustConfirmEmail } from '../../hooks/useMustConfirmEmail';
import { useSettle } from '../../hooks/useSettle';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { Subtitle } from '../common/Subtitle';
import { Avatar } from '../ui/avatar';
import { ConfirmEmailNotice } from '../user/ConfirmEmail';
import { SearchUserSelect } from '../user/SearchUserSelect';

export type EditWishlistManagementProps = {
  wishlist: DetailedWishlist;
};

export const EditWishlistManagement = ({ wishlist }: EditWishlistManagementProps) => {
  const queryClient = useQueryClient();
  const settle = useSettle();
  const mustConfirmEmail = useMustConfirmEmail();
  const invalidateWishlist = () =>
    queryClient.invalidateQueries({ queryKey: useWishlistPageQuery.getKey({ wishlistId: wishlist.id }) });

  const { mutateAsync: addCoOwnerMutation } = useAddWishlistCoOwnerMutation();
  const addCoOwner = async (userId: UserId) => {
    const added = await settle(addCoOwnerMutation({ id: wishlist.id, input: { userId } }), {
      success: 'Co-gestionnaire ajouté avec succès',
    });
    if (!added) return;

    void invalidateWishlist();
  };

  const { mutateAsync: removeCoOwnerMutation } = useRemoveWishlistCoOwnerMutation();
  const removeCoOwner = async () => {
    const removed = await settle(removeCoOwnerMutation({ id: wishlist.id }), {
      success: 'Co-gestionnaire retiré avec succès',
    });
    if (!removed) return;

    void invalidateWishlist();
  };

  const renderAddCoOwner = () =>
    mustConfirmEmail ? (
      <ConfirmEmailNotice>Confirmez votre adresse email pour ajouter un co-gestionnaire.</ConfirmEmailNotice>
    ) : (
      <SearchUserSelect
        label="Ajouter un co-gestionnaire"
        onChange={value => {
          if (typeof value !== 'string') void addCoOwner(value.id);
        }}
        excluded={{ userIds: [wishlist.owner.id], emails: [] }}
        acceptNewUsers={false}
      />
    );

  return (
    <Card>
      <Subtitle>Co-gestionnaire</Subtitle>
      <p className="mb-5 text-muted-foreground text-sm leading-relaxed">
        En mode partagé, vous pouvez ajouter un co-gestionnaire qui pourra gérer la liste comme vous (ajouter/supprimer
        des items, modifier la liste, etc.).
      </p>

      {wishlist.coOwner ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border p-3">
          <Avatar src={wishlist.coOwner.pictureUrl}>
            {wishlist.coOwner.firstName[0]}
            {wishlist.coOwner.lastName[0]}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">
              {wishlist.coOwner.firstName} {wishlist.coOwner.lastName}
            </p>
          </div>
          <ConfirmButton
            confirmTitle="Retirer le co-gestionnaire ?"
            confirmText={
              <span>
                Êtes-vous sûr de vouloir retirer le co-gestionnaire{' '}
                <b>
                  {wishlist.coOwner.firstName} {wishlist.coOwner.lastName}
                </b>{' '}
                ?
              </span>
            }
            variant="destructive-outline"
            destructive
            className="max-sm:w-full"
            onClick={() => removeCoOwner()}
          >
            <UserMinus /> Retirer
          </ConfirmButton>
        </div>
      ) : (
        renderAddCoOwner()
      )}
    </Card>
  );
};
