import type { LucideIcon } from 'lucide-react';

import { CalendarDays, Gift, List, TreePine } from 'lucide-react';

export type NavigationItem = {
  /** Side navigation. */
  label: string;
  /** Under the icon of the mobile bar, about 70px wide on the smallest phones. */
  shortLabel: string;
  to: '/events' | '/wishlists' | '/secret-santas' | '/reserved-items';
  icon: LucideIcon;
};

export const NAVIGATION_ITEMS: NavigationItem[] = [
  { label: 'Évènements', shortLabel: 'Évènements', to: '/events', icon: CalendarDays },
  { label: 'Mes listes', shortLabel: 'Listes', to: '/wishlists', icon: List },
  { label: 'Secret Santa', shortLabel: 'Santa', to: '/secret-santas', icon: TreePine },
  { label: 'Cadeaux réservés', shortLabel: 'Réservés', to: '/reserved-items', icon: Gift },
];
