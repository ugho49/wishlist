import type { StartIntent } from './start-intents';

import { cn } from '../../utils/cn';
import { ChoiceCard } from '../common/ChoiceCard';
import { START_INTENT_VALUES, START_INTENTS } from './start-intents';

export type StartIntentListProps = {
  onSelect: (intent: StartIntent) => void;
  className?: string;
};

export const StartIntentList = ({ onSelect, className }: StartIntentListProps) => (
  <ul className={cn('flex flex-col gap-3', className)}>
    {START_INTENT_VALUES.map(intent => {
      const { title, text, icon, tint } = START_INTENTS[intent];
      return (
        <li key={intent}>
          <ChoiceCard title={title} text={text} icon={icon} tint={tint} onClick={() => onSelect(intent)} />
        </li>
      );
    })}
  </ul>
);
