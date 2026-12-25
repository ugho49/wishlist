import type { NotificationSettingsQuery } from '../../gql';

import { useQueryClient } from '@tanstack/react-query';
import { match } from 'ts-pattern';

import {
  isRejection,
  type NotificationChannel,
  type NotificationType,
  rejectionMessage,
  rejectionPattern,
  useNotificationSettingsQuery,
  useUpdateNotificationPreferenceMutation,
} from '../../gql';
import { useToast } from '../../hooks/useToast';
import { Card } from '../common/Card';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { ChannelPicker } from '../notifications/ChannelPicker';
import { includesPush, NOTIFICATION_COPY } from '../notifications/notification-copy';
import { PushDeviceCard } from '../notifications/PushDeviceCard';
import { Alert } from '../ui/alert';
import { IconBadge } from './IconBadge';

const QUERY_KEY = ['NotificationSettings'];

type Settings = Extract<NotificationSettingsQuery['notificationSettings'], { __typename: 'NotificationSettings' }>;

const withChannel = (settings: Settings, type: NotificationType, channel: NotificationChannel): Settings => ({
  ...settings,
  preferences: settings.preferences.map(preference =>
    preference.type === type ? { ...preference, channel } : preference,
  ),
});

export const UserTabNotifications = () => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useNotificationSettingsQuery(undefined, { select: d => d.notificationSettings });
  const settings = data?.__typename === 'NotificationSettings' ? data : undefined;
  const queryRejection = data && isRejection(data) ? data : undefined;
  const withPush = Boolean(settings?.pushPublicKey);
  const pushWithoutDevice =
    withPush && settings?.pushDevices.length === 0 && settings.preferences.some(p => includesPush(p.channel));

  const setSettings = (update: (settings: Settings) => Settings) =>
    queryClient.setQueryData<NotificationSettingsQuery>(QUERY_KEY, old =>
      old?.notificationSettings.__typename === 'NotificationSettings'
        ? { notificationSettings: update(old.notificationSettings) }
        : old,
    );

  const { mutateAsync: updatePreference } = useUpdateNotificationPreferenceMutation();

  // Saved right away, shown before the API answers, put back when it refuses
  const handleChange = async (type: NotificationType, channel: NotificationChannel, previous: NotificationChannel) => {
    const rollback = () => setSettings(current => withChannel(current, type, previous));
    setSettings(current => withChannel(current, type, channel));

    try {
      const res = await updatePreference({ input: { type, channel } });

      match(res.updateNotificationPreference)
        .with({ __typename: 'NotificationPreference' }, () => undefined)
        .with({ __typename: 'BusinessRuleRejection' }, rejection => {
          rollback();
          addToast({ message: rejection.message, variant: 'error' });
        })
        .with(rejectionPattern, rejection => {
          rollback();
          addToast({ message: rejectionMessage(rejection), variant: 'error' });
        })
        .exhaustive();
    } catch {
      rollback();
      addToast({ message: "Votre choix n'a pas pu être enregistré", variant: 'error' });
    }
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {withPush ? <PushDeviceCard /> : null}

      <Card>
        <Loader loading={isLoading}>
          <Subtitle>Vos notifications</Subtitle>
          <p className="mb-4 text-muted-foreground text-sm leading-relaxed">
            {withPush
              ? 'Choisissez comment être prévenu pour chaque notification. Vos choix sont enregistrés automatiquement.'
              : 'Choisissez les e-mails que vous souhaitez recevoir. Vos choix sont enregistrés automatiquement.'}
          </p>

          {queryRejection ? <Alert severity="error">{rejectionMessage(queryRejection)}</Alert> : null}

          {pushWithoutDevice ? (
            <Alert className="mb-4">
              Aucun appareil ne reçoit encore les notifications push : elles vous arrivent par e-mail en attendant.
            </Alert>
          ) : null}

          {settings ? (
            <ul className="@container divide-y">
              {settings.preferences.map(preference => {
                const copy = NOTIFICATION_COPY[preference.type];

                return (
                  <li
                    key={preference.type}
                    className="flex @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_27.5rem] flex-col @3xl:items-center gap-3 @3xl:gap-6 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <IconBadge>{copy.icon}</IconBadge>
                      <div className="min-w-0">
                        <p className="font-medium leading-snug">{copy.title}</p>
                        <p className="mt-0.5 text-muted-foreground text-sm leading-snug">{copy.description}</p>
                      </div>
                    </div>
                    <ChannelPicker
                      label={copy.title}
                      value={preference.channel}
                      withPush={withPush}
                      canBeDisabled={preference.canBeDisabled}
                      onChange={channel => void handleChange(preference.type, channel, preference.channel)}
                    />
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Loader>
      </Card>
    </div>
  );
};
