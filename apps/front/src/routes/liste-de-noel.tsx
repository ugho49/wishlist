import { createFileRoute } from '@tanstack/react-router';

import { ChristmasPage } from '../components/landing/occasions/ChristmasPage';
import { SEO } from '../components/SEO';

export const Route = createFileRoute('/liste-de-noel')({
  component: () => (
    <>
      <SEO page="/liste-de-noel" />
      <ChristmasPage />
    </>
  ),
});
