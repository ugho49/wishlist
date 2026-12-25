import { Link } from '@tanstack/react-router';

import { EmptyState } from '../common/EmptyState';
import { Title } from '../common/Title';
import { Button } from '../ui/button';

export const WishlistNotFound = () => (
  <>
    <Title breadcrumbs={[{ label: 'Mes listes', to: '/wishlists' }, { label: 'Liste introuvable' }]}>
      Liste introuvable
    </Title>
    <EmptyState
      genieVariant="lost"
      className="mt-8"
      title="Même le génie ne la trouve pas…"
      subtitle="Cette liste a peut-être été supprimée, ou vous n'avez pas les droits pour y accéder."
      actions={
        <Button asChild size="lg">
          <Link to="/wishlists">Voir mes listes</Link>
        </Button>
      }
    />
  </>
);
