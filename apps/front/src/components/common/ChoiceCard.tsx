import type { LucideIcon } from 'lucide-react';

import { ChevronRight } from 'lucide-react';

import { cn } from '../../utils/cn';
import { Card } from './Card';

export type ChoiceCardProps = {
  title: string;
  text: string;
  icon: LucideIcon;
  /** Colors of the icon. */
  tint: string;
  onClick: () => void;
};

/** One of the few ways to go on, on a page that asks a single question. */
export const ChoiceCard = ({ title, text, icon: Icon, tint, onClick }: ChoiceCardProps) => (
  <Card asChild interactive className="flex items-center gap-3.5 text-left md:p-4">
    <button type="button" onClick={onClick}>
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-full', tint)}>
        <Icon className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-heading font-semibold leading-snug">{title}</span>
        <span className="mt-0.5 block text-muted-foreground text-sm leading-snug">{text}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
    </button>
  </Card>
);
