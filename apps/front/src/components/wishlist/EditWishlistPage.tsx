import type { WishlistId } from '@wishlist/common';
import type { RootState } from '../../core/store';

import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import { Alert, Box, Container, Tab, Tabs } from '@mui/material';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { isRejection, rejectionMessage, useWishlistPageQuery, WishlistMode } from '../../gql';
import { Loader } from '../common/Loader';
import { Title } from '../common/Title';
import { SEO } from '../SEO';
import { EditWishlistEvent } from './EditWishlistEvents';
import { EditWishlistInformations } from './EditWishlistInformations';
import { EditWishlistManagement } from './EditWishlistManagement';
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
    icon: <InfoOutlinedIcon />,
  },
  {
    value: TabValues.events,
    label: 'Evènements',
    icon: <CalendarMonthIcon />,
  },
];

const MANAGEMENT_TAB = {
  value: TabValues.management,
  label: 'Gestion',
  icon: <ManageAccountsIcon />,
};

const mapState = (state: RootState) => state.auth.user?.id;

interface EditWishlistPageProps {
  wishlistId: WishlistId;
}

export const EditWishlistPage = ({ wishlistId }: EditWishlistPageProps) => {
  const [tabs, setTabs] = useState(BASE_TABS);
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

  const breadcrumbs = wishlistBreadcrumbs(wishlist, fromEvent, 'edit');

  useEffect(() => {
    if (isShared && isOwner) {
      setTabs(prev => [...prev, MANAGEMENT_TAB]);
    }
  }, [isShared, isOwner]);

  return (
    <>
      <SEO
        title={`Modifier la liste de souhaits ${wishlist?.title || ''}`}
        description={`Modifier la liste de souhaits ${wishlist?.title || ''}.`}
        canonical={`/wishlists/${wishlistId}/edit`}
      />
      <Box>
        <Title breadcrumbs={breadcrumbs}>Modifier la liste</Title>
        <Loader loading={loading}>
          {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}
          {!queryRejection && (!wishlist || !currentUserCanEdit) && <WishlistNotFound />}
          {wishlist && currentUserCanEdit && (
            <Container maxWidth="md">
              <Box sx={{ borderBottom: 1, borderColor: 'divider', marginBottom: '20px' }}>
                <Tabs
                  value={tab}
                  onChange={(_, newValue) =>
                    navigate({ search: prev => ({ ...prev, tab: newValue as TabValues }), replace: true })
                  }
                  variant="fullWidth"
                  scrollButtons="auto"
                  allowScrollButtonsMobile
                >
                  {tabs.map(tabItem => (
                    <Tab
                      key={tabItem.value}
                      value={tabItem.value}
                      label={tabItem.label}
                      iconPosition="start"
                      icon={tabItem.icon}
                    />
                  ))}
                </Tabs>
              </Box>
              {tab === TabValues.informations && <EditWishlistInformations wishlist={wishlist} />}
              {tab === TabValues.events && (
                <EditWishlistEvent wishlistId={wishlist.id} events={wishlist.events} isPublic={wishlist.isPublic} />
              )}
              {tab === TabValues.management && <EditWishlistManagement wishlist={wishlist} />}
            </Container>
          )}
        </Loader>
      </Box>
    </>
  );
};
