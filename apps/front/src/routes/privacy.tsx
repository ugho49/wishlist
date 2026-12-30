import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';

import { PrivacyPolicyPage } from '../components/legal/PrivacyPolicyPage';

export const Route = createFileRoute('/privacy')({
  component: () => (
    <>
      <SEO page="/privacy" />
      <PrivacyPolicyPage />
    </>
  ),
});
