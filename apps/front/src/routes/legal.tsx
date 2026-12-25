import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';

import { LegalNoticePage } from '../components/legal/LegalNoticePage';

export const Route = createFileRoute('/legal')({
  component: () => (
    <>
      <SEO
        title="Mentions légales"
        description="Qui édite Wishlist, qui héberge le site et comment nous écrire."
        canonical="/legal"
        indexByRobots
      />
      <LegalNoticePage />
    </>
  ),
});
