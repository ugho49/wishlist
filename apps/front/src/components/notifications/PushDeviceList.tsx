import type { PushDevice } from './push-device';

import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';
import { Chip, styled } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { match } from 'ts-pattern';

import { rejectionMessage, rejectionPattern, useRemovePushDeviceMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { brandColors } from '../../theme';
import { ConfirmButton } from '../common/ConfirmButton';
import { SessionDeviceIcon } from '../user/SessionDeviceIcon';
import { pushDeviceDetails, pushDeviceName, sortPushDevices } from './push-device';

const Section = styled('section')(({ theme }) => ({
  marginTop: theme.spacing(2),
  paddingTop: theme.spacing(2),
  borderTop: `1px solid ${theme.palette.grey[200]}`,
}));

const SectionTitle = styled('h3')(({ theme }) => ({
  margin: 0,
  fontSize: '0.8rem',
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: theme.palette.text.secondary,
}));

const Devices = styled('ul')(({ theme }) => ({
  margin: theme.spacing(1, 0, 0),
  padding: 0,
  listStyle: 'none',
}));

/** Icon, texts, then the action: on the right on desktop, under the texts on phones. */
const Device = styled('li')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: '40px minmax(0, 1fr)',
  alignItems: 'center',
  columnGap: theme.spacing(1.75),
  rowGap: theme.spacing(0.5),
  padding: theme.spacing(1.5, 0),
  '& + &': {
    borderTop: `1px solid ${theme.palette.grey[100]}`,
  },
  '&:last-of-type': {
    paddingBottom: 0,
  },
  [theme.breakpoints.up('sm')]: {
    gridTemplateColumns: '40px minmax(0, 1fr) auto',
  },
}));

const DeviceIcon = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  borderRadius: 12,
  color: theme.palette.primary.main,
  backgroundColor: brandColors.mistLight,
}));

const DeviceTexts = styled('div')({
  minWidth: 0,
});

const DeviceName = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(0.75),
  margin: 0,
  fontWeight: 600,
  fontSize: '0.9rem',
  lineHeight: 1.3,
  color: theme.palette.text.primary,
}));

const DeviceMeta = styled('p')(({ theme }) => ({
  margin: 0,
  marginTop: theme.spacing(0.25),
  fontSize: '0.8rem',
  lineHeight: 1.4,
  color: theme.palette.text.secondary,
}));

const DeviceAction = styled('div')(({ theme }) => ({
  gridColumn: 2,
  justifySelf: 'start',
  marginLeft: theme.spacing(-1),
  [theme.breakpoints.up('sm')]: {
    gridColumn: 3,
    justifySelf: 'end',
    marginLeft: 0,
  },
}));

const formatDate = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATE_MED);
const formatDateTime = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

type PushDeviceListProps = {
  devices: PushDevice[];
  /** This browser, which keeps its switch instead of a remove button. */
  currentDeviceId?: string;
};

/** The user's devices with push on: any other device can be removed from here. */
export const PushDeviceList = ({ devices, currentDeviceId }: PushDeviceListProps) => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const { mutateAsync: removePushDevice } = useRemovePushDeviceMutation();
  const [removingId, setRemovingId] = useState<string>();

  if (devices.length === 0) {
    return null;
  }

  const remove = async (device: PushDevice) => {
    setRemovingId(device.id);
    try {
      const res = await removePushDevice({ input: { id: device.id } });

      match(res.removePushDevice)
        .with({ __typename: 'VoidOutput' }, () =>
          addToast({ message: `Notifications retirées de ${pushDeviceName(device)}`, variant: 'info' }),
        )
        .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
        .exhaustive();
    } catch {
      addToast({ message: "L'appareil n'a pas pu être retiré. Réessayez dans un instant.", variant: 'error' });
    } finally {
      setRemovingId(undefined);
      // Also when not found: removed meanwhile from another device
      void queryClient.invalidateQueries({ queryKey: ['NotificationSettings'] });
    }
  };

  return (
    <Section aria-labelledby="push-devices-title">
      <SectionTitle id="push-devices-title">Appareils qui reçoivent les notifications</SectionTitle>
      <Devices>
        {sortPushDevices(devices, currentDeviceId).map(device => {
          const current = device.id === currentDeviceId;

          return (
            <Device key={device.id}>
              <DeviceIcon>
                <SessionDeviceIcon type={device.device.type} fontSize="small" />
              </DeviceIcon>
              <DeviceTexts>
                <DeviceName>
                  {pushDeviceName(device)}
                  {current ? <Chip size="small" color="primary" label="Cet appareil" /> : null}
                </DeviceName>
                <DeviceMeta>{pushDeviceDetails(device)}</DeviceMeta>
                <DeviceMeta>
                  Activées le {formatDate(device.createdAt)} · Dernière ouverture {formatDateTime(device.updatedAt)}
                </DeviceMeta>
              </DeviceTexts>
              {current ? null : (
                <DeviceAction>
                  <ConfirmButton
                    confirmTitle="Retirer cet appareil ?"
                    confirmText={`Les notifications n'arriveront plus sur ${pushDeviceName(device)}. Vous pourrez les réactiver depuis cet appareil.`}
                    confirmButton="Retirer"
                    onClick={() => void remove(device)}
                    loading={removingId === device.id}
                    disabled={Boolean(removingId)}
                    size="small"
                    variant="text"
                    color="error"
                    startIcon={<NotificationsOffOutlinedIcon fontSize="small" />}
                  >
                    Retirer
                  </ConfirmButton>
                </DeviceAction>
              )}
            </Device>
          );
        })}
      </Devices>
    </Section>
  );
};
