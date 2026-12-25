import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { PublicRouteErrorScreen } from '../../components/common/PublicRouteErrorScreen';
import { CreatePublicWishlistPage } from '../../components/wishlist/public/CreatePublicWishlistPage';
import { WishlistOccasion } from '../../gql';

export const Route = createFileRoute('/lists/new')({
  validateSearch: z.object({
    /** Back from signing up: creates the list filled before. */
    resume: z.boolean().optional().catch(undefined),
    occasion: z.enum(WishlistOccasion).optional().catch(undefined),
  }),
  errorComponent: PublicRouteErrorScreen,
  component: () => (
    <>
      <SEO
        title="Créer une liste de mariage, de naissance ou d'anniversaire"
        description="Créez votre liste de cadeaux gratuite et partagez-la avec un simple lien. Vos proches la consultent sans compte et réservent leurs cadeaux sans doublon."
        canonical="/lists/new"
        indexByRobots
      />
      <CreatePublicWishlistPage />
    </>
  ),
});
