import type { ReactNode } from 'react';

import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { WishlistOccasion } from '../../gql';
import { cn } from '../../utils/cn';
import { Genie } from '../common/Genie';
import { Button } from '../ui/button';
import { SegmentedControl } from '../ui/toggle-group';
import { BABY_WISHES, WEDDING_WISHES } from './landing-data';
import { PublicWishList } from './WishList';

const FAMILY_LISTS = [
  { emoji: '👩', title: 'Les envies de Léa', by: 'Léa' },
  { emoji: '👶', title: 'Liste de Gabin', by: 'Gérée par Léa et Thomas' },
  { emoji: '👵', title: 'La liste de Mamie Jo', by: 'Mamie Jo' },
];

const FamilyLists = () => (
  <ul className="divide-y">
    {FAMILY_LISTS.map(list => (
      <li key={list.title} className="flex min-h-18 items-center gap-3 py-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-full bg-muted text-2xl leading-none"
        >
          {list.emoji}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-foreground">{list.title}</span>
          <span className="block truncate text-sm text-muted-foreground">{list.by}</span>
        </span>
      </li>
    ))}
  </ul>
);

const SecretSantaDraw = () => (
  <div className="flex items-center gap-5 py-4">
    <Genie variant="santa" size={132} />
    <p className="text-muted-foreground">
      Hugo, tu offres à
      <strong className="block font-heading text-3xl leading-tight font-semibold text-foreground">Mamie Jo</strong>
      <span className="mt-2 block text-sm">Budget max 30&nbsp;€</span>
    </p>
  </div>
);

type OccasionValue = 'christmas' | 'secret-santa' | 'wedding' | 'birth';

type Occasion = {
  value: OccasionValue;
  label: string;
  title: string;
  text: string;
  action: ReactNode;
  example: ReactNode;
};

const OCCASIONS: Occasion[] = [
  {
    value: 'christmas',
    label: 'Noël',
    title: 'Toute la famille au même endroit',
    text: 'Un événement réunit les listes de chacun, même celle des enfants, que les parents gèrent à deux.',
    action: (
      <Link to="/register" search={{ redirectUrl: '/events/new' }}>
        Créer un événement
      </Link>
    ),
    example: <FamilyLists />,
  },
  {
    value: 'secret-santa',
    label: 'Secret Santa',
    title: 'Le tirage se fait tout seul',
    text: 'Ajoutez les prénoms et les emails, fixez un budget, et chacun reçoit son tirage. Même sans compte.',
    action: <Link to="/secret-santas/new">Organiser un Secret Santa</Link>,
    example: <SecretSantaDraw />,
  },
  {
    value: 'wedding',
    label: 'Mariage',
    title: 'Un seul lien pour tous vos invités',
    text: "Ils ouvrent la liste sans s'inscrire et voient ce qui est déjà pris. Personne n'offre deux fois la même chose.",
    action: (
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Wedding }}>
        Créer une liste de mariage
      </Link>
    ),
    example: <PublicWishList wishes={WEDDING_WISHES} />,
  },
  {
    value: 'birth',
    label: 'Naissance',
    title: 'Les bonnes tailles, sans doublon',
    text: "Collez le lien d'un article, précisez la taille ou la couleur, et vos proches choisissent.",
    action: (
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Birth }}>
        Créer une liste de naissance
      </Link>
    ),
    example: <PublicWishList wishes={BABY_WISHES} />,
  },
];

export const OccasionsSection = () => {
  const [selected, setSelected] = useState<OccasionValue>('christmas');

  return (
    <section aria-labelledby="occasions-title" className="border-y bg-card px-4 py-16 md:py-24">
      <div className="mx-auto max-w-4xl">
        <h2 id="occasions-title" className="text-center text-3xl text-balance md:text-4xl">
          Vous préparez quoi&nbsp;?
        </h2>
        <SegmentedControl
          aria-label="Occasion"
          fullWidth
          options={OCCASIONS}
          value={selected}
          onChange={setSelected}
          className="mx-auto mt-8 grid max-w-xl grid-cols-2 sm:flex [&>button]:h-11"
        />
        {/* All the examples share one grid cell, so the page does not jump from one to the next. */}
        <div className="mt-8 grid grid-cols-1" aria-live="polite">
          {OCCASIONS.map(occasion => (
            <div
              key={occasion.value}
              className={cn(
                'col-start-1 row-start-1 grid grid-cols-1 content-start gap-6 md:grid-cols-2 md:items-center md:gap-12',
                occasion.value !== selected && 'invisible',
              )}
            >
              <div>
                <h3 className="text-2xl text-balance">{occasion.title}</h3>
                <p className="mt-2 text-lg text-pretty text-muted-foreground">{occasion.text}</p>
                <Button asChild variant="outline" className="mt-5">
                  {occasion.action}
                </Button>
              </div>
              <div className="rounded-2xl border bg-background px-5 py-2">{occasion.example}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
