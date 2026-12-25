import type { SegmentedOption } from '../ui/toggle-group';

import { SegmentedControl } from '../ui/toggle-group';

export type ReservedItemsPeriod = 'all' | 'reserved' | 'past';

const PERIOD_OPTIONS: SegmentedOption<ReservedItemsPeriod>[] = [
  { value: 'all', label: 'Tous' },
  { value: 'reserved', label: 'Réservés' },
  { value: 'past', label: 'Passés' },
];

export type ReservedItemsPeriodSwitchProps = {
  value: ReservedItemsPeriod;
  onChange: (period: ReservedItemsPeriod) => void;
};

export const ReservedItemsPeriodSwitch = ({ value, onChange }: ReservedItemsPeriodSwitchProps) => (
  <SegmentedControl
    aria-label="Filtrer les cadeaux"
    value={value}
    options={PERIOD_OPTIONS}
    onChange={onChange}
    fullWidth
    className="mb-4 sm:w-80"
  />
);
