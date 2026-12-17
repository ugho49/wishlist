import type { ReactNode } from 'react';
import type { AdminUserDetailQuery } from '../../../gql';

import { Alert, Chip, styled } from '@mui/material';
import { DateTime } from 'luxon';

import { NotificationChannel } from '../../../gql';
import { brandColors } from '../../../theme';
import { AdminSection } from '../../admin/AdminSection';
import { SessionDeviceIcon } from '../../user/SessionDeviceIcon';
import { CHANNEL_COPY, includesPush, NOTIFICATION_COPY } from '../notification-copy';
import { pushDeviceDetails, pushDeviceName, sortPushDevices } from '../push-device';
import { PUSH_SERVICE_COPY } from '../push-service-copy';

type AdminUser = Extract<AdminUserDetailQuery['adminUser'], { __typename: 'UserFull' }>;
type AdminPushDevice = AdminUser['pushDevices'][number];
type AdminNotificationPreference = AdminUser['notificationPreferences'][number];

const Sections = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
}));

const SectionHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
}));

const SectionTitle = styled('h2')(({ theme }) => ({
  margin: 0,
  fontSize: '0.9375rem',
  fontWeight: 600,
  color: theme.palette.text.primary,
}));

const SectionHint = styled('p')(({ theme }) => ({
  margin: theme.spacing(0.5, 0, 1),
  fontSize: '0.8125rem',
  lineHeight: 1.5,
  color: theme.palette.text.secondary,
  '&:last-child': {
    marginBottom: 0,
  },
}));

const NoDeviceAlert = styled(Alert)(({ theme }) => ({
  margin: theme.spacing(1, 0),
}));

const Rows = styled('ul')({
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/** Icon, texts, then the value: on the right on desktop, under the texts on phones. */
const Row = styled('li')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '36px minmax(0, 1fr)',
  alignItems: 'center',
  columnGap: theme.spacing(2),
  rowGap: theme.spacing(1),
  padding: theme.spacing(1.5, 0),
  '& + &': {
    borderTop: `1px solid ${theme.palette.grey[200]}`,
  },
  '&:last-of-type': {
    paddingBottom: 0,
  },
  [theme.breakpoints.up('sm')]: {
    gridTemplateColumns: '36px minmax(0, 1fr) auto',
  },
}));

const RowIcon = styled('span', { shouldForwardProp: prop => prop !== 'tone' })<{ tone: 'brand' | 'neutral' }>(
  ({ theme, tone }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 10,
    color: tone === 'brand' ? theme.palette.primary.main : theme.palette.text.primary,
    backgroundColor: tone === 'brand' ? brandColors.mistLight : theme.palette.grey[100],
  }),
);

const RowCopy = styled('div')({
  minWidth: 0,
});

const RowTitle = styled('p')(({ theme }) => ({
  margin: 0,
  fontWeight: 600,
  fontSize: '0.875rem',
  lineHeight: 1.3,
  color: theme.palette.text.primary,
}));

const RowDescription = styled('p')(({ theme }) => ({
  margin: 0,
  marginTop: theme.spacing(0.25),
  fontSize: '0.75rem',
  lineHeight: 1.4,
  color: theme.palette.text.secondary,
}));

const RowValue = styled('div')(({ theme }) => ({
  gridColumn: 2,
  justifySelf: 'start',
  [theme.breakpoints.up('sm')]: {
    gridColumn: 3,
    justifySelf: 'end',
  },
}));

const DeviceDates = styled('dl')(({ theme }) => ({
  margin: 0,
  display: 'grid',
  gridTemplateColumns: 'auto auto',
  columnGap: theme.spacing(1),
  rowGap: theme.spacing(0.25),
  fontSize: '0.75rem',
  lineHeight: 1.4,
  '& dt': {
    color: theme.palette.text.secondary,
  },
  '& dd': {
    margin: 0,
    fontWeight: 500,
    color: theme.palette.text.primary,
    fontVariantNumeric: 'tabular-nums',
  },
  [theme.breakpoints.up('sm')]: {
    '& dt': {
      textAlign: 'right',
    },
  },
}));

const ChannelChip = styled(Chip)({
  '& .MuiChip-icon, & .MuiChip-icon svg': {
    fontSize: 16,
  },
});

const formatDateTime = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

const devicesLabel = (count: number) => `${count} appareil${count > 1 ? 's' : ''}`;

type ReadOnlyRowProps = {
  icon: ReactNode;
  tone: 'brand' | 'neutral';
  title: string;
  description: string;
  value: ReactNode;
};

const ReadOnlyRow = ({ icon, tone, title, description, value }: ReadOnlyRowProps) => (
  <Row>
    <RowIcon tone={tone}>{icon}</RowIcon>
    <RowCopy>
      <RowTitle>{title}</RowTitle>
      <RowDescription>{description}</RowDescription>
    </RowCopy>
    <RowValue>{value}</RowValue>
  </Row>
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
    <Sections>
      <AdminSection>
        <SectionHeader>
          <SectionTitle>Notifications push</SectionTitle>
          <Chip
            size="small"
            color={pushEnabled ? 'success' : 'default'}
            label={pushEnabled ? `Activées · ${devicesLabel(pushDevices.length)}` : 'Non activées'}
          />
        </SectionHeader>
        <SectionHint>
          {pushEnabled
            ? "Les appareils sur lesquels l'utilisateur a accepté les notifications. La dernière ouverture se met à jour à chaque visite de l'app sur l'appareil."
            : "L'utilisateur n'a accepté les notifications push sur aucun appareil."}
        </SectionHint>
        {pushEnabled ? (
          <Rows>
            {devices.map(device => (
              <ReadOnlyRow
                key={device.id}
                icon={<SessionDeviceIcon type={device.device.type} fontSize="small" />}
                tone="neutral"
                title={pushDeviceName(device)}
                description={`${pushDeviceDetails(device)} · Push ${PUSH_SERVICE_COPY[device.service].label}`}
                value={
                  <DeviceDates>
                    <dt>Activées le</dt>
                    <dd>{formatDateTime(device.createdAt)}</dd>
                    <dt>Dernière ouverture</dt>
                    <dd>{formatDateTime(device.updatedAt)}</dd>
                  </DeviceDates>
                }
              />
            ))}
          </Rows>
        ) : null}
      </AdminSection>

      <AdminSection>
        <SectionTitle>Canaux par notification</SectionTitle>
        <SectionHint>Les choix de l'utilisateur dans son profil, en lecture seule.</SectionHint>

        {pushWithoutDevice ? (
          <NoDeviceAlert severity="info">
            Sans appareil abonné, les notifications prévues en push partent par e-mail.
          </NoDeviceAlert>
        ) : null}

        <Rows>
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
                  <ChannelChip
                    size="small"
                    variant="outlined"
                    color={preference.channel === NotificationChannel.None ? 'default' : 'primary'}
                    icon={channel.icon}
                    label={channel.label}
                  />
                }
              />
            );
          })}
        </Rows>
      </AdminSection>
    </Sections>
  );
};
