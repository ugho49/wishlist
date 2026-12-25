import { useNavigate, useSearch } from '@tanstack/react-router';
import { Bell, IdCard, Lock, MonitorSmartphone } from 'lucide-react';

import { useCurrentUser } from '../../hooks/useCurrentUser';
import { Loader } from '../common/Loader';
import { LegalLinks } from '../legal/LegalLinks';
import { InstallAppBanner } from '../pwa/InstallAppBanner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ProfilePictureButton } from './ProfilePictureButton';
import { ProfileTab } from './profile-tab';
import { UserTabConnections } from './UserTabConnections';
import { UserTabInformations } from './UserTabInformations';
import { UserTabNotifications } from './UserTabNotifications';
import { UserTabPassword } from './UserTabPassword';

const tabs = [
  {
    value: ProfileTab.informations,
    label: 'Informations',
    icon: <IdCard />,
  },
  {
    value: ProfileTab.connections,
    label: 'Connexions',
    icon: <MonitorSmartphone />,
  },
  {
    value: ProfileTab.notifications,
    label: 'Notifications',
    icon: <Bell />,
  },
  {
    value: ProfileTab.password,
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
        onValueChange={newValue => void navigate({ search: { tab: newValue as ProfileTab }, replace: true })}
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
        <TabsContent value={ProfileTab.informations}>
          <UserTabInformations />
        </TabsContent>
        <TabsContent value={ProfileTab.connections}>
          <UserTabConnections />
        </TabsContent>
        <TabsContent value={ProfileTab.notifications}>
          <UserTabNotifications />
        </TabsContent>
        <TabsContent value={ProfileTab.password}>
          <UserTabPassword />
        </TabsContent>
      </Tabs>

      <LegalLinks label="Informations légales" className="mt-6" />
    </>
  );
};
