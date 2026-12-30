import { createFileRoute } from '@tanstack/react-router';

import { SecretSantaPage } from '../components/landing/occasions/SecretSantaPage';
import { SEO } from '../components/SEO';

export const Route = createFileRoute('/tirage-secret-santa')({
  component: () => (
    <>
      <SEO page="/tirage-secret-santa" />
      <SecretSantaPage />
    </>
  ),
});
