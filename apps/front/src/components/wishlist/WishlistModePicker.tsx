import type { LucideIcon } from 'lucide-react';

import { ChevronRight, Eye, EyeOff, HeartHandshake, Lock, UserPlus, UserRound } from 'lucide-react';

import { WishlistMode } from '../../gql';
import { cn } from '../../utils/cn';
import { Badge } from '../ui/badge';
import { WISHLIST_MODE_LABELS } from './wishlist-mode';

type ModeOption = {
  mode: WishlistMode;
  icon: LucideIcon;
  title: string;
  description: string;
  facts: { icon: LucideIcon; text: string }[];
};

const MODE_OPTIONS: ModeOption[] = [
  {
    mode: WishlistMode.Surprise,
    icon: UserRound,
    title: 'Moi',
    description: 'Votre liste de souhaits pour un anniversaire, Noël…',
    facts: [
      { icon: Eye, text: 'Les participants de vos évènements voient vos souhaits et les réservent' },
      { icon: EyeOff, text: 'Vous ne voyez pas qui offre quoi : la surprise reste entière' },
    ],
  },
  {
    mode: WishlistMode.Shared,
    icon: HeartHandshake,
    title: "Quelqu'un d'autre",
    description: 'Un enfant, un proche sans compte… Vous gérez sa liste à sa place.',
    facts: [
      { icon: Eye, text: 'Vous voyez qui réserve quoi, pour coordonner les cadeaux' },
      { icon: UserPlus, text: "Vous pouvez ajouter un co-gestionnaire, l'autre parent par exemple" },
    ],
  },
];

export type WishlistModePickerProps = {
  value?: WishlistMode;
  onChange: (mode: WishlistMode) => void;
};

export const WishlistModePicker = ({ value, onChange }: WishlistModePickerProps) => (
  <div className="flex flex-col gap-3">
    {MODE_OPTIONS.map(({ mode, icon: Icon, title, description, facts }) => (
      <button
        key={mode}
        type="button"
        onClick={() => onChange(mode)}
        className={cn(
          'group flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-[border-color,background-color,box-shadow] hover:border-primary/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2',
          value === mode && 'border-primary bg-accent/50',
        )}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary max-sm:hidden">
          <Icon aria-hidden className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-heading font-semibold text-lg leading-snug">{title}</span>
            <Badge variant="secondary">{WISHLIST_MODE_LABELS[mode]}</Badge>
            <ChevronRight
              aria-hidden
              className="ml-auto size-5 shrink-0 max-sm:hidden text-muted-foreground group-hover:text-primary"
            />
          </span>
          <span className="mt-1 block text-muted-foreground text-sm">{description}</span>
          <span className="mt-3 flex flex-col gap-1.5 text-sm leading-snug">
            {facts.map(({ icon: FactIcon, text }) => (
              <span key={text} className="flex items-start gap-2">
                <FactIcon aria-hidden className="mt-px size-4 shrink-0 text-primary" />
                {text}
              </span>
            ))}
          </span>
        </span>
      </button>
    ))}

    <p className="flex items-start gap-2 text-muted-foreground text-xs">
      <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
      Ce choix ne pourra plus être modifié après la création.
    </p>
  </div>
);
