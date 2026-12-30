import { createFileRoute } from '@tanstack/react-router';

import { WeddingPage } from '../components/landing/occasions/WeddingPage';
import { SEO } from '../components/SEO';

export const Route = createFileRoute('/liste-de-mariage')({
  component: () => (
    <>
      <SEO page="/liste-de-mariage" />
      <WeddingPage />
    </>
  ),
});
