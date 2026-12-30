import { useState } from 'react';

import { silenceAnalytics } from '../../core/analytics';
import { isMeasurementRefused, storeMeasurementChoice } from '../../core/usage/measurement-choice';
import { Card } from '../common/Card';
import { ChoiceLabel, Switch } from '../ui/choice';

/** Turns off, on this device, everything that measures how the site is used. */
export const MeasurementSwitch = () => {
  const [accepted, setAccepted] = useState(() => !isMeasurementRefused());

  const choose = (accept: boolean) => {
    storeMeasurementChoice(accept);
    if (!accept) silenceAnalytics();
    setAccepted(accept);
  };

  return (
    <Card asChild className="px-4 py-3">
      <ChoiceLabel control={<Switch checked={accepted} onCheckedChange={choose} />}>
        {accepted ? "Mesure d'audience acceptée sur cet appareil" : "Mesure d'audience refusée sur cet appareil"}
      </ChoiceLabel>
    </Card>
  );
};
