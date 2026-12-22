import { useNavigate } from '@tanstack/react-router';

import { Genie } from '../common/Genie';
import { StartIntentList } from '../onboarding/StartIntentList';
import { START_INTENTS } from '../onboarding/start-intents';

/** The first page of the app while there is no event: every way to start, not only an event. */
export const EmptyEventsState = () => {
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex w-full max-w-xl animate-fade-in-up flex-col gap-6 pt-6 md:pt-12">
      <div className="flex items-center gap-4">
        <Genie variant="calendar" size={96} floating />
        <div>
          <h1 className="text-2xl leading-tight">Rien de prévu pour l'instant</h1>
          <p className="mt-1 text-muted-foreground">Et si on organisait quelque chose&nbsp;?</p>
        </div>
      </div>
      <StartIntentList onSelect={intent => void navigate(START_INTENTS[intent].link)} />
    </div>
  );
};
