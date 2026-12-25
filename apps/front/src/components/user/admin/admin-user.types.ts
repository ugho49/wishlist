import type { AdminUserDetailQuery } from '../../../gql';

export type AdminUserDetail = Extract<AdminUserDetailQuery['adminUser'], { __typename: 'UserFull' }>;

export type AdminUserSession = AdminUserDetail['sessions'][number];
