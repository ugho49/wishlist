import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { RefuseEmailChangePage } from '../components/auth/RefuseEmailChangePage';

export const Route = createFileRoute('/refuse-email-change')({
  validateSearch: z.object({
    token: z.string().optional().default(''),
  }),
  component: () => {
    const { token } = Route.useSearch();
    return (
      <>
        <SEO title="Annulation du changement d'email" canonical="/refuse-email-change" />
        <RefuseEmailChangePage token={token} />
      </>
    );
  },
});
