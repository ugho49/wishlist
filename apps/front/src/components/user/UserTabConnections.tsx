import { UserTabSessions } from './UserTabSessions';
import { UserTabSocial } from './UserTabSocial';

export const UserTabConnections = () => (
  <div className="flex flex-col gap-4 md:gap-6">
    <UserTabSocial />
    <UserTabSessions />
  </div>
);
