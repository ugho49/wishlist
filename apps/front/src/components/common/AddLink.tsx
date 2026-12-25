import type { ComponentProps } from 'react';

import { createLink } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { Button } from '../ui/button';

type AddAnchorProps = ComponentProps<'a'> & {
  /** All that phones show. */
  verb: string;
  /** What it adds: on phones, only screen readers get it. */
  object: string;
};

const AddAnchor = ({ verb, object, ...props }: AddAnchorProps) => (
  <Button asChild className="h-10 px-4">
    <a {...props}>
      <Plus aria-hidden />
      <span>
        {verb}
        <span className="max-sm:sr-only"> {object}</span>
      </span>
    </a>
  </Button>
);

/**
 * Adds to a list, at the end of the line of its title. Opens a route, with typed `to`, `params` and `search`.
 *
 * @example
 * <Title action={<AddLink to="/events/new" verb="Créer" object="un évènement" />}>Évènements</Title>
 */
export const AddLink = createLink(AddAnchor);
