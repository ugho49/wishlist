import { Link } from '@tanstack/react-router';

import { EmptyState } from '../common/EmptyState';
import { Title } from '../common/Title';
import { Button } from '../ui/button';

export const EventNotFound = () => (
  <>
    <Title breadcrumbs={[{ label: 'Évènements', to: '/events' }, { label: 'Évènement introuvable' }]}>
      Évènement introuvable
    </Title>
    <EmptyState
      genieVariant="lost"
      className="mt-8"
      title="Même le génie ne le trouve pas…"
      subtitle="Cet évènement a peut-être été supprimé, ou vous n'avez pas les droits pour y accéder."
      actions={
        <Button asChild size="lg">
          <Link to="/events">Voir mes évènements</Link>
        </Button>
      }
    />
  </>
);
