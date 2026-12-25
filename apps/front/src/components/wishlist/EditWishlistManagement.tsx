import type { UserId } from '@wishlist/common';
import type { DetailedWishlist } from './wishlist.types';

import { useQueryClient } from '@tanstack/react-query';
import { UserMinus } from 'lucide-react';
import { match } from 'ts-pattern';

import {
  rejectionMessage,
  rejectionPattern,
  useAddWishlistCoOwnerMutation,
  useRemoveWishlistCoOwnerMutation,
} from '../../gql';
import { useToast } from '../../hooks/useToast';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { Subtitle } from '../common/Subtitle';
import { Avatar } from '../ui/avatar';
import { SearchUserSelect } from '../user/SearchUserSelect';

export type EditWishlistManagementProps = {
  wishlist: DetailedWishlist;
};

export const EditWishlistManagement = ({ wishlist }: EditWishlistManagementProps) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const invalidateWishlist = () =>
    queryClient.invalidateQueries({ queryKey: ['WishlistPage', { wishlistId: wishlist.id }] });

  const { mutateAsync: addCoOwnerMutation } = useAddWishlistCoOwnerMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });
  const addCoOwner = async (userId: UserId) => {
    const res = await addCoOwnerMutation({ id: wishlist.id, input: { userId } });
    match(res.addWishlistCoOwner)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Co-gestionnaire ajouté avec succès', variant: 'success' });
        void invalidateWishlist();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const { mutateAsync: removeCoOwnerMutation } = useRemoveWishlistCoOwnerMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });
  const removeCoOwner = async () => {
    const res = await removeCoOwnerMutation({ id: wishlist.id });
    match(res.removeWishlistCoOwner)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Co-gestionnaire retiré avec succès', variant: 'success' });
        void invalidateWishlist();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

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
            <p className="truncate text-muted-foreground text-sm">{wishlist.coOwner.email}</p>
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
        <SearchUserSelect
          label="Ajouter un co-gestionnaire"
          onChange={value => {
            if (typeof value !== 'string') void addCoOwner(value.id);
          }}
          excludedEmails={[wishlist.owner.email]}
          acceptNewUsers={false}
        />
      )}
    </Card>
  );
};
