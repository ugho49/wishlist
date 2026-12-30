import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';

import { LegalNoticePage } from '../components/legal/LegalNoticePage';

export const Route = createFileRoute('/legal')({
  component: () => (
    <>
      <SEO page="/legal" />
      <LegalNoticePage />
    </>
  ),
});
