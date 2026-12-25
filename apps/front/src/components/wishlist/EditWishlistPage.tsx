import type { WishlistId } from '@wishlist/common';
import type { RootState } from '../../core/store';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { CalendarDays, Info, UserCog } from 'lucide-react';
import { useSelector } from 'react-redux';

import { isRejection, rejectionMessage, useWishlistPageQuery, WishlistMode } from '../../gql';
import { Loader } from '../common/Loader';
import { Title } from '../common/Title';
import { SEO } from '../SEO';
import { Alert } from '../ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { EditWishlistEvent } from './EditWishlistEvents';
import { EditWishlistInformations } from './EditWishlistInformations';
import { EditWishlistManagement } from './EditWishlistManagement';
import { findListSecretSanta } from './secret-santa-list';
import { WishlistNotFound } from './WishlistNotFound';
import { wishlistBreadcrumbs } from './wishlist-breadcrumbs';

export enum TabValues {
  informations = 'informations',
  events = 'events',
  management = 'management',
}

const BASE_TABS = [
  {
    value: TabValues.informations,
    label: 'Informations',
    icon: <Info />,
  },
  {
    value: TabValues.events,
    label: 'Evènements',
    icon: <CalendarDays />,
  },
];

const MANAGEMENT_TAB = {
  value: TabValues.management,
  label: 'Gestion',
  icon: <UserCog />,
};

const mapState = (state: RootState) => state.auth.user?.id;

interface EditWishlistPageProps {
  wishlistId: WishlistId;
}

export const EditWishlistPage = ({ wishlistId }: EditWishlistPageProps) => {
  const { tab, fromEvent } = useSearch({ from: '/_authenticated/_with-layout/wishlists/$wishlistId/edit' });
  const { data, isLoading: loading } = useWishlistPageQuery({ wishlistId }, { select: d => d.wishlist });
  const wishlist = data?.__typename === 'Wishlist' ? data : undefined;
  const queryRejection = data && isRejection(data) && data.__typename !== 'NotFoundRejection' ? data : undefined;
  const currentUserId = useSelector(mapState);
  const navigate = useNavigate({ from: '/wishlists/$wishlistId/edit' });
  const currentUserCanEdit =
    !!wishlist && (wishlist.owner.id === currentUserId || wishlist.coOwner?.id === currentUserId);
  const isOwner = wishlist?.owner.id === currentUserId;
  const isShared = wishlist?.mode === WishlistMode.Shared;

  const tabs = isShared && isOwner ? [...BASE_TABS, MANAGEMENT_TAB] : BASE_TABS;

  const forSecretSanta = findListSecretSanta(wishlist?.events ?? []) !== undefined;

  const breadcrumbs = wishlistBreadcrumbs(wishlist, fromEvent, 'edit');

  return (
    <>
      <SEO
        title={`Modifier la liste de souhaits ${wishlist?.title || ''}`}
        description={`Modifier la liste de souhaits ${wishlist?.title || ''}.`}
        canonical={`/wishlists/${wishlistId}/edit`}
      />
      <Title breadcrumbs={breadcrumbs}>Modifier la liste</Title>
      <Loader loading={loading}>
        {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}
        {!queryRejection && (!wishlist || !currentUserCanEdit) && <WishlistNotFound />}
        {/* A single tab is no tab: the events of such a list are not up to its owner */}
        {wishlist && currentUserCanEdit && forSecretSanta ? (
          <div className="mx-auto max-w-2xl">
            <EditWishlistInformations wishlist={wishlist} />
          </div>
        ) : null}
        {wishlist && currentUserCanEdit && !forSecretSanta && (
          <Tabs
            value={tab}
            onValueChange={newValue =>
              navigate({ search: prev => ({ ...prev, tab: newValue as TabValues }), replace: true })
            }
            className="mx-auto max-w-2xl"
          >
            <TabsList className="mb-5">
              {tabs.map(tabItem => (
                <TabsTrigger
                  key={tabItem.value}
                  value={tabItem.value}
                  className="grow max-sm:px-2 max-sm:[&_svg]:hidden"
                >
                  {tabItem.icon} {tabItem.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={TabValues.informations}>
              <EditWishlistInformations wishlist={wishlist} />
            </TabsContent>
            <TabsContent value={TabValues.events}>
              <EditWishlistEvent wishlistId={wishlist.id} events={wishlist.events} isPublic={wishlist.isPublic} />
            </TabsContent>
            <TabsContent value={TabValues.management}>
              <EditWishlistManagement wishlist={wishlist} />
            </TabsContent>
          </Tabs>
        )}
      </Loader>
    </>
  );
};
