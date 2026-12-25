import type { LucideIcon } from 'lucide-react';

import { CalendarHeart, Gift, Heart, TreePine } from 'lucide-react';

export type StartIntent = 'secret-santa' | 'occasion' | 'event' | 'wishes';

type StartIntentInfo = {
  title: string;
  text: string;
  icon: LucideIcon;
  /** Colors of its icon. */
  tint: string;
  /** Of the button that leads there. */
  action: string;
  link:
    | { to: '/secret-santas/new'; search: { standalone: true } }
    | { to: '/events/new' }
    | { to: '/lists/new'; search?: { occasion: 'OTHER' } };
};

/** What people come here for, each with the shortest way to it. */
export const START_INTENTS: Record<StartIntent, StartIntentInfo> = {
  'secret-santa': {
    title: 'Organiser un Secret Santa',
    text: 'Le tirage au sort, sans rien installer',
    icon: TreePine,
    tint: 'bg-destructive-soft text-destructive',
    action: 'Organiser mon Secret Santa',
    // These people have no event yet: nothing to ask about it
    link: { to: '/secret-santas/new', search: { standalone: true } },
  },
  occasion: {
    title: 'Partager une liste de mariage, de naissance…',
    text: 'Un lien, ouvert à tous vos invités',
    icon: Heart,
    tint: 'bg-gold-soft text-gold-foreground',
    action: 'Créer ma liste',
    link: { to: '/lists/new' },
  },
  event: {
    title: 'Préparer Noël ou une fête à plusieurs',
    text: 'Chacun sa liste, tout le monde se coordonne',
    icon: CalendarHeart,
    tint: 'bg-info-soft text-info',
    action: 'Créer mon évènement',
    link: { to: '/events/new' },
  },
  wishes: {
    title: 'Noter mes envies',
    text: 'Pour les envoyer quand on vous les demande',
    icon: Gift,
    tint: 'bg-success-soft text-success',
    action: "Créer ma liste d'envies",
    link: { to: '/lists/new', search: { occasion: 'OTHER' } },
  },
};

export const START_INTENT_VALUES = Object.keys(START_INTENTS) as StartIntent[];
