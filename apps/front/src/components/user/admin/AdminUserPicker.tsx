import type { UserId } from '@wishlist/common';
import type { AdminUserPickerQuery } from '../../../gql';

import { Autocomplete, Avatar, TextField } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useEffect, useState } from 'react';

import { useAdminUserPickerQuery } from '../../../gql';

export type AdminPickerUser = Extract<
  AdminUserPickerQuery['adminUsers'],
  { __typename: 'AdminGetAllUsers' }
>['data'][number];

const OptionRow = styled('li')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const OptionAvatar = styled(Avatar)({
  width: 28,
  height: 28,
});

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
    { enabled: searchEnabled, select: d => d.adminUsers },
  );
  const options: AdminPickerUser[] = searchEnabled && data?.__typename === 'AdminGetAllUsers' ? data.data : [];

  return (
    <Autocomplete<AdminPickerUser>
      fullWidth
      size="small"
      disabled={disabled}
      options={options}
      value={null}
      inputValue={inputValue}
      onInputChange={(_, value) => setInputValue(value)}
      onChange={(_, user) => {
        if (user) onSelect(user);
      }}
      filterOptions={values => values}
      loading={isFetching}
      loadingText="Recherche..."
      noOptionsText={searchEnabled ? 'Aucun utilisateur' : 'Tapez au moins 2 caractères'}
      getOptionDisabled={user => excludedUserIds.includes(user.id)}
      getOptionLabel={user => `${user.firstName} ${user.lastName} (${user.email})`}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      renderOption={({ key, ...props }, user) => (
        <OptionRow key={key} {...props}>
          <OptionAvatar src={user.pictureUrl ?? undefined}>{user.firstName.substring(0, 1).toUpperCase()}</OptionAvatar>
          <span>
            <b>
              {user.firstName} {user.lastName}
            </b>{' '}
            ({user.email})
          </span>
        </OptionRow>
      )}
      renderInput={params => <TextField {...params} label={label} placeholder="Nom ou email" autoFocus={autoFocus} />}
    />
  );
};
