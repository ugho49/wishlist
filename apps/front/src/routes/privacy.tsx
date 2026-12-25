import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';

import { PrivacyPolicyPage } from '../components/legal/PrivacyPolicyPage';

export const Route = createFileRoute('/privacy')({
  component: () => (
    <>
      <SEO
        title="Politique de confidentialité"
        description="Quelles données Wishlist garde, à quoi elles servent, qui les voit et comment les faire effacer."
        canonical="/privacy"
        indexByRobots
      />
      <PrivacyPolicyPage />
    </>
  ),
});
