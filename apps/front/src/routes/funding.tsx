import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';

import { FundingPage } from '../components/partner/FundingPage';

export const Route = createFileRoute('/funding')({
  component: () => (
    <>
      <SEO
        title="Comment Wishlist reste gratuit"
        description="Pas de publicité, pas de version payante : comment Wishlist est financé, et comment désactiver les liens partenaires."
        canonical="/funding"
        indexByRobots
      />
      <FundingPage />
    </>
  ),
});
