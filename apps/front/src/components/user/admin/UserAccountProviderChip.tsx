import type { BadgeProps } from '../../ui/badge';

import { UserAccountProvider } from '../../../gql';
import { Badge } from '../../ui/badge';
import { getAccountProviderLabel } from './user-account-provider';

export type UserAccountProviderChipProps = {
  provider: UserAccountProvider;
};

const PROVIDER_VARIANTS: Record<UserAccountProvider, BadgeProps['variant']> = {
  [UserAccountProvider.Password]: 'neutral',
  [UserAccountProvider.Google]: 'info',
  [UserAccountProvider.Facebook]: 'secondary',
};

export const UserAccountProviderChip = ({ provider }: UserAccountProviderChipProps) => (
  <Badge variant={PROVIDER_VARIANTS[provider]}>{getAccountProviderLabel(provider)}</Badge>
);
