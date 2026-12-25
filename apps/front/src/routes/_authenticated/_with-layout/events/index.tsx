import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { EventListPage } from '../../../../components/event/EventListPage';
import { pageSearchParam } from '../../../../utils/validation';

export const Route = createFileRoute('/_authenticated/_with-layout/events/')({
  validateSearch: z.object({
    page: pageSearchParam(),
  }),
  component: () => (
    <>
      <SEO
        title="Mes événements"
        description="Gérez tous vos événements et leurs listes de souhaits associées."
        canonical="/events"
      />
      <EventListPage />
    </>
  ),
});
