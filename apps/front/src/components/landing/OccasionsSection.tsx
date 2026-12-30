import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Screenshot } from './landing-screens';
import type { OccasionPath } from './occasions/occasion-links';

import { Link } from '@tanstack/react-router';
import { Baby, CalendarHeart, Gem, TreePine } from 'lucide-react';

import { WishlistOccasion } from '../../gql';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { Button } from '../ui/button';
import { AppScreen } from './AppScreen';
import { SCREENS } from './landing-screens';

type Occasion = {
  label: string;
  icon: LucideIcon;
  /** Colors of its icon, those of the app. */
  tint: string;
  title: string;
  text: string;
  action: ReactNode;
  /** The page that says more. */
  page: OccasionPath;
  screen: { phone: Screenshot; desktop?: Screenshot };
  screenAlt: string;
  /** Its place in the grid. */
  className: string;
};

const OCCASIONS: Occasion[] = [
  {
    label: 'Noël',
    icon: CalendarHeart,
    tint: 'bg-success-soft text-success',
    title: 'Toute la famille au même endroit',
    text: 'Un événement réunit les listes de chacun, même celle des enfants, que les parents gèrent à deux.',
    action: (
      <Link to="/register" search={{ redirectUrl: '/events/new' }}>
        Créer un événement
      </Link>
    ),
    page: '/liste-de-noel',
    screen: SCREENS.christmas,
    screenAlt: 'L’événement «\u00a0Noël en famille\u00a0» et les listes de ses participants, de Mamie Jo à Gabin.',
    className: 'md:col-span-3',
  },
  {
    label: 'Secret Santa',
    icon: TreePine,
    tint: 'bg-white/10 text-gold',
    title: 'Le tirage se fait tout seul',
    text: 'Ajoutez les prénoms et les emails, fixez un budget, et chacun reçoit son tirage. Même sans compte.',
    action: <Link to="/secret-santas/new">Organiser un Secret Santa</Link>,
    page: '/tirage-secret-santa',
    screen: SCREENS.secretSanta,
    screenAlt: 'La boule de Noël qui révèle à qui offrir un cadeau.',
    className: 'bg-brand text-brand-foreground [--muted-foreground:var(--brand-mist)] md:col-span-2',
  },
  {
    label: 'Mariage',
    icon: Gem,
    tint: 'bg-gold-soft text-gold-foreground',
    title: 'Un seul lien pour tous vos invités',
    text: "Ils ouvrent la liste sans s'inscrire et voient ce qui est déjà pris. Personne n'offre deux fois la même chose.",
    action: (
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Wedding }}>
        Créer une liste de mariage
      </Link>
    ),
    page: '/liste-de-mariage',
    screen: SCREENS.wedding,
    screenAlt: 'La liste de mariage de Camille et Paul, avec un bouton «\u00a0Je l’offre\u00a0» sous chaque idée.',
    className: 'md:col-span-2',
  },
  {
    label: 'Naissance',
    icon: Baby,
    tint: 'bg-info-soft text-info',
    title: 'Les bonnes tailles, sans doublon',
    text: "Collez le lien d'un article, précisez la taille ou la couleur, et vos proches choisissent.",
    action: (
      <Link to="/lists/new" search={{ occasion: WishlistOccasion.Birth }}>
        Créer une liste de naissance
      </Link>
    ),
    page: '/liste-de-naissance',
    screen: SCREENS.birth,
    screenAlt:
      'La liste de naissance de Louise\u00a0: une combinaison en taille 6 mois, un plaid écru, un train en bois.',
    className: 'md:col-span-3',
  },
];

export const OccasionsSection = () => (
  <section aria-labelledby="occasions-title" className="border-y bg-card px-4 py-16 md:py-24">
    <h2 id="occasions-title" className="text-center text-3xl text-balance md:text-4xl">
      Vous préparez quoi&nbsp;?
    </h2>
    <ul className="mx-auto mt-8 grid max-w-5xl gap-4 sm:grid-cols-2 md:mt-12 md:grid-cols-5 md:gap-6">
      {OCCASIONS.map(({ label, icon: Icon, tint, title, text, action, page, screen, screenAlt, className }) => (
        <Card
          key={label}
          asChild
          className={cn('flex h-144 flex-col overflow-hidden border-0 bg-muted p-5 shadow-none md:p-8', className)}
        >
          <li>
            <p className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
              <span aria-hidden className={cn('grid size-9 place-items-center rounded-full', tint)}>
                <Icon className="size-4.5" />
              </span>
              {label}
            </p>
            <h3 className="mt-3 text-2xl text-balance">{title}</h3>
            <p className="mt-2 text-pretty text-muted-foreground">{text}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button asChild variant="outline">
                {action}
              </Button>
              <Link
                to={page}
                aria-label={`En savoir plus : ${label}`}
                className="inline-flex min-h-11 items-center rounded-sm font-medium text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-current"
              >
                En savoir plus
              </Link>
            </div>
            {/* The card cuts the bottom of the screen */}
            <AppScreen
              {...screen}
              alt={screenAlt}
              className={cn('mx-auto mt-8 w-60 max-w-full shrink-0', screen.desktop && 'md:w-full')}
            />
          </li>
        </Card>
      ))}
    </ul>
  </section>
);
