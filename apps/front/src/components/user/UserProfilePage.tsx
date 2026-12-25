import { useNavigate, useSearch } from '@tanstack/react-router';
import { Bell, IdCard, Lock, MonitorSmartphone } from 'lucide-react';

import { useCurrentUser } from '../../hooks/useCurrentUser';
import { Loader } from '../common/Loader';
import { InstallAppBanner } from '../pwa/InstallAppBanner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ProfilePictureButton } from './ProfilePictureButton';
import { UserTabConnections } from './UserTabConnections';
import { UserTabInformations } from './UserTabInformations';
import { UserTabNotifications } from './UserTabNotifications';
import { UserTabPassword } from './UserTabPassword';

export enum TabValues {
  informations = 'informations',
  connections = 'connections',
  notifications = 'notifications',
  password = 'password',
}

const tabs = [
  {
    value: TabValues.informations,
    label: 'Informations',
    icon: <IdCard />,
  },
  {
    value: TabValues.connections,
    label: 'Connexions',
    icon: <MonitorSmartphone />,
  },
  {
    value: TabValues.notifications,
    label: 'Notifications',
    icon: <Bell />,
  },
  {
    value: TabValues.password,
    label: 'Mot de passe',
    icon: <Lock />,
  },
];

export const UserProfilePage = () => {
  const { tab } = useSearch({ from: '/_authenticated/_with-layout/user/profile' });
  const navigate = useNavigate({ from: '/user/profile' });
  const user = useCurrentUser({ required: true });

  return (
    <>
      <section className="mb-6 flex flex-col items-center gap-4">
        <Loader loading={!user} className="my-10">
          <ProfilePictureButton size="120px" />
        </Loader>

        <div className="w-full text-center">
          <h1 className="break-words text-2xl leading-tight">
            {user?.firstName} {user?.lastName}
          </h1>
          <p className="mt-0.5 truncate text-muted-foreground text-sm">{user?.email}</p>
        </div>
      </section>

      <InstallAppBanner />

      <Tabs
        value={tab}
        onValueChange={newValue => void navigate({ search: { tab: newValue as TabValues }, replace: true })}
      >
        <TabsList className="mb-5 md:mb-6">
          {tabs.map(tabItem => (
            <TabsTrigger
              key={tabItem.value}
              value={tabItem.value}
              className="flex-1 max-sm:h-14 max-sm:flex-col max-sm:gap-1 max-sm:px-0.5 max-sm:text-xs"
            >
              {tabItem.icon}
              {tabItem.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={TabValues.informations}>
          <UserTabInformations />
        </TabsContent>
        <TabsContent value={TabValues.connections}>
          <UserTabConnections />
        </TabsContent>
        <TabsContent value={TabValues.notifications}>
          <UserTabNotifications />
        </TabsContent>
        <TabsContent value={TabValues.password}>
          <UserTabPassword />
        </TabsContent>
      </Tabs>
    </>
  );
};
