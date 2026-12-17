import type { NotificationSettingsQuery } from '../../gql';

import { Alert, Box, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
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
import { brandColors } from '../../theme';
import { Card } from '../common/Card';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { CHANNEL_PICKER_WIDTH, ChannelPicker } from '../notifications/ChannelPicker';
import { includesPush, NOTIFICATION_COPY } from '../notifications/notification-copy';
import { PushDeviceCard } from '../notifications/PushDeviceCard';

const QUERY_KEY = ['NotificationSettings'];

const Intro = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(-2),
  marginBottom: theme.spacing(2.5),
  color: theme.palette.text.secondary,
}));

const NoDeviceAlert = styled(Alert)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  borderRadius: 12,
}));

const Preferences = styled('ul')({
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

const Preference = styled('li')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  padding: theme.spacing(2, 0),
  '& + &': {
    borderTop: `1px solid ${theme.palette.grey[200]}`,
  },
  '&:last-of-type': {
    paddingBottom: 0,
  },
  [theme.breakpoints.up('md')]: {
    display: 'grid',
    gridTemplateColumns: `minmax(0, 1fr) ${CHANNEL_PICKER_WIDTH}px`,
    alignItems: 'center',
    gap: theme.spacing(3),
  },
}));

const Description = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.75),
  flex: 1,
  minWidth: 0,
}));

const IconBadge = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 40,
  height: 40,
  borderRadius: 12,
  color: theme.palette.primary.main,
  backgroundColor: brandColors.mistLight,
}));

const PreferenceTexts = styled(Box)({
  minWidth: 0,
});

const PreferenceTitle = styled(Typography)(({ theme }) => ({
  fontWeight: 600,
  lineHeight: 1.3,
  color: theme.palette.text.primary,
}));

const PreferenceDescription = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(0.25),
  lineHeight: 1.4,
  color: theme.palette.text.secondary,
}));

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
    <Stack spacing={3}>
      {withPush && <PushDeviceCard />}

      <Card>
        <Loader loading={isLoading}>
          <Subtitle>Vos notifications</Subtitle>
          <Intro variant="body2">
            {withPush
              ? 'Choisissez comment être prévenu pour chaque notification. Vos choix sont enregistrés automatiquement.'
              : 'Choisissez les e-mails que vous souhaitez recevoir. Vos choix sont enregistrés automatiquement.'}
          </Intro>

          {queryRejection && <Alert severity="error">{rejectionMessage(queryRejection)}</Alert>}

          {pushWithoutDevice && (
            <NoDeviceAlert severity="info">
              Aucun appareil ne reçoit encore les notifications push : elles vous arrivent par e-mail en attendant.
            </NoDeviceAlert>
          )}

          {settings && (
            <Preferences>
              {settings.preferences.map(preference => {
                const copy = NOTIFICATION_COPY[preference.type];

                return (
                  <Preference key={preference.type}>
                    <Description>
                      <IconBadge>{copy.icon}</IconBadge>
                      <PreferenceTexts>
                        <PreferenceTitle variant="body1">{copy.title}</PreferenceTitle>
                        <PreferenceDescription variant="body2">{copy.description}</PreferenceDescription>
                      </PreferenceTexts>
                    </Description>
                    <ChannelPicker
                      label={copy.title}
                      value={preference.channel}
                      withPush={withPush}
                      canBeDisabled={preference.canBeDisabled}
                      onChange={channel => void handleChange(preference.type, channel, preference.channel)}
                    />
                  </Preference>
                );
              })}
            </Preferences>
          )}
        </Loader>
      </Card>
    </Stack>
  );
};
