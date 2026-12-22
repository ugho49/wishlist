import type { ReactNode } from 'react';
import type { AdminUserDetailQuery } from '../../../gql';

import { DateTime } from 'luxon';

import { NotificationChannel } from '../../../gql';
import { cn } from '../../../utils/cn';
import { AdminSection } from '../../admin/AdminSection';
import { Alert } from '../../ui/alert';
import { Badge } from '../../ui/badge';
import { SessionDeviceIcon } from '../../user/SessionDeviceIcon';
import { CHANNEL_COPY, includesPush, NOTIFICATION_COPY } from '../notification-copy';
import { pushDeviceDetails, pushDeviceName, sortPushDevices } from '../push-device';
import { PUSH_SERVICE_COPY } from '../push-service-copy';

type AdminUser = Extract<AdminUserDetailQuery['adminUser'], { __typename: 'UserFull' }>;
type AdminPushDevice = AdminUser['pushDevices'][number];
type AdminNotificationPreference = AdminUser['notificationPreferences'][number];

const HINT_CLASSES = 'mt-1 text-muted-foreground text-sm';
const ROWS_CLASSES = 'mt-2 -mb-3 divide-y';

const formatDateTime = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

const devicesLabel = (count: number) => `${count} appareil${count > 1 ? 's' : ''}`;

type ReadOnlyRowProps = {
  icon: ReactNode;
  tone: 'brand' | 'neutral';
  title: string;
  description: string;
  value: ReactNode;
};

/** Icon, texts, then the value: on the right on desktop, under the texts on phones. */
const ReadOnlyRow = ({ icon, tone, title, description, value }: ReadOnlyRowProps) => (
  <li className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto]">
    <span
      className={cn(
        'flex size-9 items-center justify-center rounded-xl [&_svg]:size-4.5',
        tone === 'brand' ? 'bg-secondary text-primary' : 'bg-muted text-foreground',
      )}
    >
      {icon}
    </span>
    <div className="min-w-0">
      <p className="font-medium text-sm">{title}</p>
      <p className="mt-0.5 text-muted-foreground text-xs">{description}</p>
    </div>
    <div className="justify-self-start max-sm:col-start-2">{value}</div>
  </li>
);

type AdminUserNotificationsProps = {
  pushDevices: AdminPushDevice[];
  preferences: AdminNotificationPreference[];
};

/** Read only: the devices that receive the user's push notifications and the channel of each notification. */
export const AdminUserNotifications = ({ pushDevices, preferences }: AdminUserNotificationsProps) => {
  const pushEnabled = pushDevices.length > 0;
  const pushWithoutDevice = !pushEnabled && preferences.some(preference => includesPush(preference.channel));
  // The device used last comes first
  const devices = sortPushDevices(pushDevices);

  return (
    <div className="flex flex-col gap-4">
      <AdminSection>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg">Notifications push</h2>
          <Badge variant={pushEnabled ? 'success' : 'neutral'}>
            {pushEnabled ? `Activées · ${devicesLabel(pushDevices.length)}` : 'Non activées'}
          </Badge>
        </div>
        <p className={HINT_CLASSES}>
          {pushEnabled
            ? "Les appareils sur lesquels l'utilisateur a accepté les notifications. La dernière ouverture se met à jour à chaque visite de l'app sur l'appareil."
            : "L'utilisateur n'a accepté les notifications push sur aucun appareil."}
        </p>
        {pushEnabled ? (
          <ul className={ROWS_CLASSES}>
            {devices.map(device => (
              <ReadOnlyRow
                key={device.id}
                icon={<SessionDeviceIcon type={device.device.type} />}
                tone="neutral"
                title={pushDeviceName(device)}
                description={`${pushDeviceDetails(device)} · Push ${PUSH_SERVICE_COPY[device.service].label}`}
                value={
                  <dl className="grid grid-cols-[auto_auto] gap-x-2 gap-y-0.5 text-xs [&_dd]:font-medium [&_dd]:tabular-nums [&_dt]:text-muted-foreground sm:[&_dt]:text-right">
                    <dt>Activées le</dt>
                    <dd>{formatDateTime(device.createdAt)}</dd>
                    <dt>Dernière ouverture</dt>
                    <dd>{formatDateTime(device.updatedAt)}</dd>
                  </dl>
                }
              />
            ))}
          </ul>
        ) : null}
      </AdminSection>

      <AdminSection>
        <h2 className="text-lg">Canaux par notification</h2>
        <p className={HINT_CLASSES}>Les choix de l'utilisateur dans son profil, en lecture seule.</p>

        {pushWithoutDevice ? (
          <Alert severity="info" className="mt-3">
            Sans appareil abonné, les notifications prévues en push partent par e-mail.
          </Alert>
        ) : null}

        <ul className={ROWS_CLASSES}>
          {preferences.map(preference => {
            const copy = NOTIFICATION_COPY[preference.type];
            const channel = CHANNEL_COPY[preference.channel];

            return (
              <ReadOnlyRow
                key={preference.type}
                icon={copy.icon}
                tone="brand"
                title={copy.title}
                description={copy.description}
                value={
                  <Badge variant={preference.channel === NotificationChannel.None ? 'neutral' : 'secondary'}>
                    {channel.icon}
                    {channel.label}
                  </Badge>
                }
              />
            );
          })}
        </ul>
      </AdminSection>
    </div>
  );
};
