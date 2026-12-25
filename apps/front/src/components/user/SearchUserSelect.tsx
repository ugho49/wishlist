import type { UserId } from '@wishlist/common';
import type { SearchUsersSelectQuery } from '../../gql';

import uniqBy from 'lodash/uniqBy';
import { Mail } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { OPTIONAL_QUERY } from '../../core/query-client';
import {
  BusinessRuleCode,
  useSearchUsersSelectQuery,
  useUserByEmailQuery,
  useUserClosestFriendsQuery,
} from '../../gql';
import { isValidEmail } from '../../utils/validation';
import { Avatar } from '../ui/avatar';
import { Combobox } from '../ui/combobox';

/** Their email is only known to the organizers of an event they attend. */
type MiniUser = Extract<SearchUsersSelectQuery['searchUsers'], { __typename: 'SearchUsersOutput' }>['users'][number];

/** `circle`: people the user already attends an event with; `email`: account found by its exact email. */
type UserOptionType = MiniUser & { group: 'circle' | 'email' };

/** A user, or the email of someone without an account. */
export type OptionType = UserOptionType | string;

/** What the API needs to invite whoever was picked: their email, or their id when the email is not shown. */
export const toInvitee = (picked: OptionType): { email: string } | { userId: UserId } => {
  if (typeof picked === 'string') return { email: picked };
  return picked.email ? { email: picked.email } : { userId: picked.id };
};

const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 400;
const CLOSEST_FRIENDS_LIMIT = 20;

const GROUP_LABELS: Record<UserOptionType['group'] | 'invite', string> = {
  circle: 'Amis récurrents',
  email: 'Compte trouvé par email',
  invite: 'Invitation par email',
};

const normalize = (value: string) => value.trim().toLowerCase();

const matchesInput = (user: MiniUser, input: string) =>
  normalize(`${user.firstName} ${user.lastName} ${user.email ?? ''}`).includes(normalize(input));

const byName = (a: MiniUser, b: MiniUser) =>
  `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'fr', { sensitivity: 'base' });

export type SearchUserSelectProps = {
  label?: string;
  disabled?: boolean;
  onChange: (value: OptionType) => void;
  /** Who is already in. The email of a user is not always known, so both are needed. */
  excluded: { userIds: UserId[]; emails: (string | null | undefined)[] };
  acceptNewUsers?: boolean;
};

/**
 * Picks a user among the people the current user already attends an event with (searched by name, or by
 * email when it is shown), or by the exact email of any account. The rest of the user base is never searchable: the
 * exact-email lookup is rate limited by the API.
 */
export const SearchUserSelect = ({
  disabled,
  onChange,
  excluded,
  label,
  acceptNewUsers = true,
}: SearchUserSelectProps) => {
  const [inputValue, setInputValue] = useState('');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => setKeyword(inputValue.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [inputValue]);

  const { data: closestFriends = [] } = useUserClosestFriendsQuery(
    { limit: CLOSEST_FRIENDS_LIMIT },
    {
      ...OPTIONAL_QUERY,
      select: d => (d.closestFriends.__typename === 'ClosestFriendsOutput' ? d.closestFriends.users : []),
    },
  );

  const searchEnabled = keyword.length >= SEARCH_MIN_LENGTH;
  const { data: circleResults = [], isFetching: searching } = useSearchUsersSelectQuery(
    { keyword },
    {
      ...OPTIONAL_QUERY,
      enabled: searchEnabled,
      staleTime: 60_000,
      select: d => (d.searchUsers.__typename === 'SearchUsersOutput' ? d.searchUsers.users : []),
    },
  );

  const circleUsers = useMemo(
    () => uniqBy([...closestFriends, ...circleResults], user => user.id),
    [closestFriends, circleResults],
  );

  // Only look an exact email up when nobody of the circle has it: every lookup counts against a quota
  const email = isValidEmail(keyword) ? normalize(keyword) : '';
  const emailInCircle = circleUsers.some(user => user.email && normalize(user.email) === email);
  const lookupEnabled = email !== '' && !emailInCircle && !excluded.emails.includes(email);
  const { data: emailLookup, isFetching: lookingUp } = useUserByEmailQuery(
    { email },
    {
      ...OPTIONAL_QUERY,
      enabled: lookupEnabled,
      // A lookup is never repeated for the same email (window focus, remount...)
      staleTime: Number.POSITIVE_INFINITY,
      gcTime: Number.POSITIVE_INFINITY,
      retry: false,
      refetchOnWindowFocus: false,
      select: d => d.userByEmail,
    },
  );

  const emailLookupDone = lookupEnabled && emailLookup !== undefined && !lookingUp;
  const emailUser = emailLookupDone && emailLookup?.__typename === 'UserByEmailOutput' ? emailLookup.user : null;
  const rateLimited =
    emailLookupDone &&
    emailLookup?.__typename === 'BusinessRuleRejection' &&
    emailLookup.code === BusinessRuleCode.RateLimited;

  const options = useMemo<OptionType[]>(() => {
    const input = inputValue.trim();
    const circleOptions = circleUsers
      .filter(user => input === '' || matchesInput(user, input))
      .map<UserOptionType>(user => ({ ...user, group: 'circle' }));

    // Closest friends first (by number of shared events), then the other search results by name
    const friendIds = new Set(closestFriends.map(user => user.id));
    const sortedCircleOptions = [
      ...circleOptions.filter(user => friendIds.has(user.id)),
      ...circleOptions.filter(user => !friendIds.has(user.id)).sort(byName),
    ];

    const result: OptionType[] = [...sortedCircleOptions];

    if (emailUser && normalize(input) === email) {
      result.push({ ...emailUser, email, group: 'email' });
    }

    // No account found (or the lookup was refused): the address can still be invited
    const canInvite = acceptNewUsers && emailLookupDone && !emailUser && normalize(input) === email;
    if (canInvite) {
      result.push(email);
    }

    return result;
  }, [inputValue, circleUsers, closestFriends, emailUser, email, emailLookupDone, acceptNewUsers]);

  const loading = searching || lookingUp || inputValue.trim() !== keyword;

  const noOptionsText = (() => {
    if (email && emailLookupDone && !emailUser && !acceptNewUsers) return 'Aucun compte avec cet email';
    if (inputValue.trim().length < SEARCH_MIN_LENGTH) return 'Tapez un nom ou un email';
    return 'Aucun résultat';
  })();

  const helperText = (() => {
    if (rateLimited) return 'Trop de recherches par email, réessayez plus tard';
    if (acceptNewUsers) {
      return "Vous ne trouvez pas la personne ? Entrez son email complet pour l'inviter sur Wishlist";
    }
    return 'Recherchez parmi vos amis, ou entrez un email complet';
  })();

  return (
    <Combobox<OptionType>
      label={label}
      placeholder="Rechercher un participant ..."
      helperText={helperText}
      error={rateLimited}
      disabled={disabled}
      options={options}
      loading={loading}
      emptyText={noOptionsText}
      keepOpenOnSelect
      inputValue={inputValue}
      onInputChange={setInputValue}
      onSelect={option => {
        onChange(option);
        setInputValue('');
      }}
      groupBy={option => (typeof option === 'string' ? GROUP_LABELS.invite : GROUP_LABELS[option.group])}
      getOptionKey={option => (typeof option === 'string' ? option : option.id)}
      getOptionDisabled={option =>
        typeof option === 'string' ? excluded.emails.includes(option) : excluded.userIds.includes(option.id)
      }
      renderOption={option =>
        typeof option === 'string' ? (
          <>
            <Avatar className="size-9 bg-gold-soft text-gold-foreground">
              <Mail aria-hidden />
            </Avatar>
            <span className="min-w-0">
              <span className="block text-muted-foreground text-xs">Inviter le participant par son email:</span>
              <span className="block truncate font-medium">{option}</span>
            </span>
          </>
        ) : (
          <>
            <Avatar src={option.pictureUrl} className="size-9" />
            <span className="min-w-0">
              <span className="block truncate font-medium">
                {option.firstName} {option.lastName}
              </span>
              {option.email ? (
                <span className="block truncate text-muted-foreground text-xs">{option.email}</span>
              ) : null}
            </span>
          </>
        )
      }
    />
  );
};
