import { Loader, Parent, ResolveField, Resolver } from '@znight/graphql';

import { type NotificationPreference, type PushDevice, type UserFull } from '../../../gql/generated-types';
import { NotificationPreferencesByUserId, PushDevicesByUserId } from '../notification.dataloader';

/** Read only: what the admins see of a user's notifications. UserFull is only reachable by the admins. */
@Resolver('UserFull')
export class NotificationAdminFieldResolver {
  @ResolveField()
  pushDevices(
    @Parent() user: UserFull,
    @Loader() pushDevicesLoader: Loader<PushDevicesByUserId>,
  ): Promise<PushDevice[]> {
    return pushDevicesLoader.load(user.id);
  }

  @ResolveField()
  notificationPreferences(
    @Parent() user: UserFull,
    @Loader() notificationPreferencesLoader: Loader<NotificationPreferencesByUserId>,
  ): Promise<NotificationPreference[]> {
    return notificationPreferencesLoader.load(user.id);
  }
}
