import type { LucideIcon } from 'lucide-react';

import { Baby, Cake, Gem, Gift, House } from 'lucide-react';

import { WishlistOccasion } from '../../../gql';

type OccasionInfo = {
  label: string;
  icon: LucideIcon;
  /** Colors of its icon. */
  tint: string;
  titleExample: string;
  dateLabel: string;
  /** Whether the owners usually keep the surprise of who offers what. */
  surprise: boolean;
};

export const OCCASIONS: Record<WishlistOccasion, OccasionInfo> = {
  [WishlistOccasion.Wedding]: {
    label: 'Mariage',
    icon: Gem,
    tint: 'bg-gold-soft text-gold-foreground',
    titleExample: 'Mariage de Léa & Tom',
    dateLabel: 'Date du mariage',
    surprise: false,
  },
  [WishlistOccasion.Birth]: {
    label: 'Naissance',
    icon: Baby,
    tint: 'bg-info-soft text-info',
    titleExample: 'Bienvenue à Jules',
    dateLabel: 'Date prévue',
    surprise: false,
  },
  [WishlistOccasion.Birthday]: {
    label: 'Anniversaire',
    icon: Cake,
    tint: 'bg-destructive-soft text-destructive',
    titleExample: 'Les 30 ans de Camille',
    dateLabel: "Date de l'anniversaire",
    surprise: true,
  },
  [WishlistOccasion.Housewarming]: {
    label: 'Crémaillère',
    icon: House,
    tint: 'bg-success-soft text-success',
    titleExample: 'La crémaillère de Nina et Paul',
    dateLabel: 'Date de la crémaillère',
    surprise: false,
  },
  [WishlistOccasion.Other]: {
    label: 'Autre',
    icon: Gift,
    tint: 'bg-secondary text-secondary-foreground',
    titleExample: 'Mes envies',
    dateLabel: 'Date',
    surprise: true,
  },
};

/** In the order they are offered. */
export const OCCASION_VALUES = [
  WishlistOccasion.Wedding,
  WishlistOccasion.Birth,
  WishlistOccasion.Birthday,
  WishlistOccasion.Housewarming,
  WishlistOccasion.Other,
];
