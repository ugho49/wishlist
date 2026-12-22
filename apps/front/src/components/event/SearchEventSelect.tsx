import type { EventSelectAvailableEventsQuery } from '../../gql';

import { MAX_EVENTS_BY_LIST } from '@wishlist/common';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';

import { Combobox } from '../ui/combobox';
import { EventIcon } from './EventIcon';

export type SelectableEvent = Extract<
  EventSelectAvailableEventsQuery['events'],
  { __typename: 'GetEventsPagedResponse' }
>['data'][number];

export type SearchEventSelectProps = {
  label?: string;
  options: SelectableEvent[];
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  onChange: (value: SelectableEvent) => void;
  excludedEventIds: string[];
};

/** "Noel" also finds "Noël". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

export const SearchEventSelect = ({
  label,
  excludedEventIds,
  onChange,
  options,
  disabled,
  error = false,
  loading = false,
}: SearchEventSelectProps) => {
  const [search, setSearch] = useState('');
  const matchingOptions = useMemo(() => {
    const keyword = normalize(search);
    return options.filter(option => normalize(option.title).includes(keyword));
  }, [options, search]);

  return (
    <Combobox
      label={label}
      placeholder="Sélectionner un évènement"
      helperText={`Vous ne pouvez pas séléctionner plus de ${MAX_EVENTS_BY_LIST} évènements auxquels vous souhaitez que cette liste apparaisse`}
      error={error}
      loading={loading}
      disabled={disabled}
      options={matchingOptions}
      inputValue={search}
      onInputChange={setSearch}
      getOptionKey={option => option.id}
      getOptionDisabled={option => excludedEventIds.includes(option.id)}
      onSelect={option => {
        setSearch('');
        onChange(option);
      }}
      renderOption={option => (
        <>
          <EventIcon icon={option.icon ?? undefined} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{option.title}</span>
            <span className="block text-muted-foreground text-xs">
              {DateTime.fromISO(option.eventDate).toLocaleString(DateTime.DATE_MED)}
            </span>
          </span>
        </>
      )}
    />
  );
};
