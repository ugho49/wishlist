import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { PublicRouteErrorScreen } from '../../components/common/PublicRouteErrorScreen';
import { CreateStandaloneSecretSantaPage } from '../../components/secret-santa/standalone/CreateStandaloneSecretSantaPage';

export const Route = createFileRoute('/secret-santas/new')({
  validateSearch: z.object({
    /** Back from signing up: creates the Secret Santa filled before. */
    resume: z.boolean().optional().catch(undefined),
    /** Not in an event, so nothing to ask before the form. */
    standalone: z.boolean().optional().catch(undefined),
  }),
  errorComponent: PublicRouteErrorScreen,
  component: () => (
    <>
      <SEO
        title="Organiser un Secret Santa"
        description="Créez votre Secret Santa en une minute : invitez vos proches avec un lien, le tirage au sort se fait tout seul et chacun reçoit son nom par email."
        canonical="/secret-santas/new"
        indexByRobots
      />
      <CreateStandaloneSecretSantaPage />
    </>
  ),
});
