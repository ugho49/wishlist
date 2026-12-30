import { createFileRoute } from '@tanstack/react-router';

import { BirthdayPage } from '../components/landing/occasions/BirthdayPage';
import { SEO } from '../components/SEO';

export const Route = createFileRoute('/liste-anniversaire')({
  component: () => (
    <>
      <SEO page="/liste-anniversaire" />
      <BirthdayPage />
    </>
  ),
});
