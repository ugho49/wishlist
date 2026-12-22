import { Link } from '@tanstack/react-router';

import { SEO } from '../SEO';
import { Button } from '../ui/button';
import { GenieScreen } from './GenieScreen';

export const NotFoundPage = () => (
  <>
    <SEO title="Page introuvable" indexByRobots={false} />
    <GenieScreen
      genieVariant="lost"
      eyebrow="404"
      title="Ce vœu n'existe pas"
      subtitle="La page que vous cherchez s'est volatilisée. Le génie vous ramène en lieu sûr."
      action={
        <Button asChild size="lg">
          <Link to="/">Retour à l'accueil</Link>
        </Button>
      }
    />
  </>
);
