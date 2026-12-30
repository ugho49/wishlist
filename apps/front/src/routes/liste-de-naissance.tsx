import { createFileRoute } from '@tanstack/react-router';

import { BirthPage } from '../components/landing/occasions/BirthPage';
import { SEO } from '../components/SEO';

export const Route = createFileRoute('/liste-de-naissance')({
  component: () => (
    <>
      <SEO page="/liste-de-naissance" />
      <BirthPage />
    </>
  ),
});
