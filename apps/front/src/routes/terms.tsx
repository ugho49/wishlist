import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';

import { TermsOfServicePage } from '../components/legal/TermsOfServicePage';

export const Route = createFileRoute('/terms')({
  component: () => (
    <>
      <SEO page="/terms" />
      <TermsOfServicePage />
    </>
  ),
});
