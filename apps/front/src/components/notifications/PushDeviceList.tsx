import type { PushDevice } from './push-device';

import { useQueryClient } from '@tanstack/react-query';
import { BellOff } from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { match } from 'ts-pattern';

import { rejectionMessage, rejectionPattern, useRemovePushDeviceMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { ConfirmButton } from '../common/ConfirmButton';
import { Badge } from '../ui/badge';
import { IconBadge } from '../user/IconBadge';
import { SessionDeviceIcon } from '../user/SessionDeviceIcon';
import { pushDeviceDetails, pushDeviceName, sortPushDevices } from './push-device';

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
    <section aria-labelledby="push-devices-title" className="mt-4 border-t pt-4">
      <h3 id="push-devices-title" className="font-medium font-sans text-muted-foreground text-sm">
        Appareils qui reçoivent les notifications
      </h3>
      <ul className="mt-1 divide-y">
        {sortPushDevices(devices, currentDeviceId).map(device => {
          const current = device.id === currentDeviceId;

          return (
            <li
              key={device.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 py-3 last:pb-0 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <IconBadge>
                <SessionDeviceIcon type={device.device.type} />
              </IconBadge>
              <div className="min-w-0 text-muted-foreground text-sm leading-snug">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-foreground">
                  {pushDeviceName(device)}
                  {current ? <Badge variant="success">Cet appareil</Badge> : null}
                </p>
                <p className="mt-0.5">{pushDeviceDetails(device)}</p>
                <p className="mt-0.5">
                  Activées le {formatDate(device.createdAt)} · Dernière ouverture {formatDateTime(device.updatedAt)}
                </p>
              </div>
              {current ? null : (
                <ConfirmButton
                  confirmTitle="Retirer cet appareil ?"
                  confirmText={`Les notifications n'arriveront plus sur ${pushDeviceName(device)}. Vous pourrez les réactiver depuis cet appareil.`}
                  confirmButton="Retirer"
                  onClick={() => void remove(device)}
                  loading={removingId === device.id}
                  disabled={Boolean(removingId)}
                  destructive
                  size="sm"
                  variant="destructive-ghost"
                  className="col-start-2 -ml-3 h-10 justify-self-start sm:col-start-3 sm:ml-0"
                >
                  <BellOff />
                  Retirer
                </ConfirmButton>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
