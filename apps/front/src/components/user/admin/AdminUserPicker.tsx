import type { UserId } from '@wishlist/common';
import type { AdminUserPickerQuery } from '../../../gql';

import { useEffect, useState } from 'react';

import { OPTIONAL_QUERY } from '../../../core/query-client';
import { useAdminUserPickerQuery } from '../../../gql';
import { Avatar } from '../../ui/avatar';
import { Combobox } from '../../ui/combobox';

export type AdminPickerUser = Extract<
  AdminUserPickerQuery['adminUsers'],
  { __typename: 'AdminGetAllUsers' }
>['data'][number];

const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 300;

type AdminUserPickerProps = {
  label?: string;
  /** Shown but not selectable (e.g. the user already picked for another role). */
  excludedUserIds?: UserId[];
  disabled?: boolean;
  autoFocus?: boolean;
  onSelect: (user: AdminPickerUser) => void;
};

/** Admin search over every user (name or email), unlike the circle-limited `SearchUserSelect`. */
export const AdminUserPicker = ({
  label = 'Rechercher un utilisateur',
  excludedUserIds = [],
  disabled,
  autoFocus,
  onSelect,
}: AdminUserPickerProps) => {
  const [inputValue, setInputValue] = useState('');
  const [criteria, setCriteria] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => setCriteria(inputValue.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [inputValue]);

  const searchEnabled = criteria.length >= SEARCH_MIN_LENGTH;
  const { data, isFetching } = useAdminUserPickerQuery(
    { input: { criteria, limit: 10 } },
    { ...OPTIONAL_QUERY, enabled: searchEnabled, select: d => d.adminUsers },
  );
  const options: AdminPickerUser[] = searchEnabled && data?.__typename === 'AdminGetAllUsers' ? data.data : [];

  return (
    <Combobox
      label={label}
      placeholder="Nom ou email"
      autoFocus={autoFocus}
      disabled={disabled}
      options={options}
      getOptionKey={user => user.id}
      getOptionDisabled={user => excludedUserIds.includes(user.id)}
      inputValue={inputValue}
      onInputChange={setInputValue}
      onSelect={user => {
        setInputValue('');
        onSelect(user);
      }}
      loading={isFetching}
      emptyText={searchEnabled ? 'Aucun utilisateur' : 'Tapez au moins 2 caractères'}
      renderOption={user => (
        <>
          <Avatar src={user.pictureUrl} className="size-8 text-xs">
            {user.firstName.substring(0, 1).toUpperCase()}
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate font-medium">
              {user.firstName} {user.lastName}
            </span>
            <span className="block truncate text-muted-foreground text-xs">{user.email}</span>
          </span>
        </>
      )}
    />
  );
};
