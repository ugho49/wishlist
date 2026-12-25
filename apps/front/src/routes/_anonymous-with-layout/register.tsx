import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { GoogleProvider } from '../../components/auth/GoogleProvider';
import { RegisterPage } from '../../components/auth/RegisterPage';

export const Route = createFileRoute('/_anonymous-with-layout/register')({
  validateSearch: z.object({
    /** Where to go once signed up, instead of the welcome page. */
    redirectUrl: z.string().optional().catch(undefined),
  }),
  component: () => (
    <>
      <SEO
        title="Créer un compte"
        description="Inscrivez-vous gratuitement sur Wishlist pour créer et partager vos listes de souhaits avec vos proches en toute simplicité."
        canonical="/register"
        indexByRobots
      />
      <GoogleProvider>
        <RegisterPage />
      </GoogleProvider>
    </>
  ),
});
