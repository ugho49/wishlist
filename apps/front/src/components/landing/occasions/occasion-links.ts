import type { LucideIcon } from 'lucide-react';

import { Baby, Cake, CalendarHeart, Gem, TreePine } from 'lucide-react';

type OccasionLink = {
  label: string;
  icon: LucideIcon;
  /** Colors of its icon, those of the app. */
  tint: string;
};

/** The page of each occasion, in the order they are offered. */
export const OCCASION_LINKS = {
  '/liste-de-noel': { label: 'Liste de Noël', icon: CalendarHeart, tint: 'bg-success-soft text-success' },
  '/liste-anniversaire': {
    label: "Liste d'anniversaire",
    icon: Cake,
    tint: 'bg-destructive-soft text-destructive',
  },
  '/liste-de-naissance': { label: 'Liste de naissance', icon: Baby, tint: 'bg-info-soft text-info' },
  '/liste-de-mariage': { label: 'Liste de mariage', icon: Gem, tint: 'bg-gold-soft text-gold-foreground' },
  '/tirage-secret-santa': { label: 'Tirage Secret Santa', icon: TreePine, tint: 'bg-brand text-gold' },
} as const satisfies Record<string, OccasionLink>;

export type OccasionPath = keyof typeof OCCASION_LINKS;

export const OCCASION_PATHS = Object.keys(OCCASION_LINKS) as OccasionPath[];
