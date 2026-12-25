import { Laptop, MonitorSmartphone, Smartphone, Tablet } from 'lucide-react';
import { match } from 'ts-pattern';

import { UserSessionDeviceType } from '../../gql';

export type SessionDeviceIconProps = {
  type: UserSessionDeviceType;
  className?: string;
};

export const SessionDeviceIcon = ({ type, className }: SessionDeviceIconProps) =>
  match(type)
    .with(UserSessionDeviceType.Mobile, () => <Smartphone className={className} />)
    .with(UserSessionDeviceType.Tablet, () => <Tablet className={className} />)
    .with(UserSessionDeviceType.Desktop, () => <Laptop className={className} />)
    .with(UserSessionDeviceType.Unknown, () => <MonitorSmartphone className={className} />)
    .exhaustive();
