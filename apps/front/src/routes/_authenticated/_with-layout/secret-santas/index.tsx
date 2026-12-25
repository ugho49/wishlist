import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { SecretSantaListPage } from '../../../../components/secret-santa/SecretSantaListPage';
import { pageSearchParam } from '../../../../utils/validation';

export const Route = createFileRoute('/_authenticated/_with-layout/secret-santas/')({
  validateSearch: z.object({
    page: pageSearchParam(),
  }),
  component: () => (
    <>
      <SEO
        title="Mes Secret Santa"
        description="Retrouvez tous les Secret Santa auxquels vous participez."
        canonical="/secret-santas"
      />
      <SecretSantaListPage />
    </>
  ),
});
