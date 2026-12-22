import type { StartIntent } from './start-intents';

import { ChevronRight } from 'lucide-react';

import { cn } from '../../utils/cn';
import { START_INTENT_VALUES, START_INTENTS } from './start-intents';

export type StartIntentListProps = {
  onSelect: (intent: StartIntent) => void;
  className?: string;
};

export const StartIntentList = ({ onSelect, className }: StartIntentListProps) => (
  <ul className={cn('flex flex-col gap-3', className)}>
    {START_INTENT_VALUES.map(intent => {
      const { title, text, icon: Icon, tint } = START_INTENTS[intent];
      return (
        <li key={intent}>
          <button
            type="button"
            onClick={() => onSelect(intent)}
            className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border bg-card p-4 text-left shadow-soft transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring active:bg-secondary"
          >
            <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-full', tint)}>
              <Icon className="size-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-heading font-semibold leading-snug">{title}</span>
              <span className="mt-0.5 block text-muted-foreground text-sm leading-snug">{text}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
          </button>
        </li>
      );
    })}
  </ul>
);
