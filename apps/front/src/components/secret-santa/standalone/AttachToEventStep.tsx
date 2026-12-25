import type { Ref } from 'react';

import { CalendarHeart, TreePine } from 'lucide-react';
import { useState } from 'react';

import { ChoiceCard } from '../../common/ChoiceCard';
import { Genie } from '../../common/Genie';
import { CreateSecretSantaFromEventDialog } from '../CreateSecretSantaFromEventDialog';

export type AttachToEventStepProps = {
  titleRef: Ref<HTMLHeadingElement>;
  onStandalone: () => void;
};

/** Asked before the form: in an event, the draw is made between its guests, and there is nothing to fill here. */
export const AttachToEventStep = ({ titleRef, onStandalone }: AttachToEventStepProps) => {
  const [eventsOpen, setEventsOpen] = useState(false);

  return (
    <>
      <div className="mb-6 flex items-center gap-4">
        <Genie variant="santa" size={88} eager />
        <div>
          <p className="text-muted-foreground">Nouveau Secret Santa</p>
          <h1 ref={titleRef} tabIndex={-1} className="text-2xl leading-tight outline-none sm:text-3xl">
            Le rattacher à un évènement&nbsp;?
          </h1>
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        <li>
          <ChoiceCard
            title="Oui, à un de mes évènements"
            text="Le tirage se fait entre ses invités"
            icon={CalendarHeart}
            tint="bg-info-soft text-info"
            onClick={() => setEventsOpen(true)}
          />
        </li>
        <li>
          <ChoiceCard
            title="Non, juste un Secret Santa"
            text="Invitez qui vous voulez avec un lien"
            icon={TreePine}
            tint="bg-destructive-soft text-destructive"
            onClick={onStandalone}
          />
        </li>
      </ul>

      <CreateSecretSantaFromEventDialog open={eventsOpen} onClose={() => setEventsOpen(false)} />
    </>
  );
};
