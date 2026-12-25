import type { LucideIcon } from 'lucide-react';
import type { RootState } from '../../core/store';

import { Link } from '@tanstack/react-router';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useSelector } from 'react-redux';

import { useLogoutWithToast } from '../../hooks/useLogoutWithToast';
import { cn } from '../../utils/cn';
import { Avatar } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { ThemePicker } from '../ui/theme-toggle';
import { Logo } from './Logo';
import { NAVIGATION_ITEMS, type NavigationItem } from './navigation-items';

const mapAuthState = (state: RootState) => state.auth;
const mapUserProfileState = (state: RootState) => state.userProfile;

const ROW_CLASSES =
  'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-muted-foreground text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring [&>svg]:size-5 [&>svg]:shrink-0';

const NavigationLink = ({
  to,
  label,
  icon: Icon,
}: {
  to: NavigationItem['to'] | '/admin';
  label: string;
  icon: LucideIcon;
}) => (
  <Link
    to={to}
    className={ROW_CLASSES}
    activeProps={{ className: cn(ROW_CLASSES, 'bg-accent font-semibold text-primary') }}
  >
    <Icon aria-hidden />
    {label}
  </Link>
);

const NavigationContent = () => {
  const { user } = useSelector(mapAuthState);
  const { pictureUrl, firstName, email } = useSelector(mapUserProfileState);
  const logout = useLogoutWithToast();

  return (
    <>
      <div className="flex shrink-0 flex-col items-center gap-2 bg-brand px-6 pt-5 pb-4 text-brand-foreground">
        <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-white">
          <Logo variant="wordmark" tone="dark" height={38} />
        </Link>
        {user?.isAdmin ? (
          <Badge variant={user.isSuperAdmin ? 'gold' : 'secondary'}>
            {user.isSuperAdmin ? 'Super-admin' : 'Admin'}
          </Badge>
        ) : null}
      </div>

      <nav aria-label="Navigation principale" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
        {NAVIGATION_ITEMS.map(({ to, label, icon }) => (
          <NavigationLink key={to} to={to} label={label} icon={icon} />
        ))}
        {user?.isAdmin ? <NavigationLink to="/admin" label="Admin" icon={ShieldCheck} /> : null}
      </nav>

      <div className="flex shrink-0 flex-col gap-2 border-t p-4">
        <ThemePicker compact />
        <Link
          to="/user/profile"
          className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          activeProps={{ className: 'bg-accent' }}
        >
          <Avatar src={pictureUrl} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-sm">{firstName}</span>
            <span className="block truncate text-muted-foreground text-xs">{email}</span>
          </span>
        </Link>
        <button type="button" className={ROW_CLASSES} onClick={() => void logout()}>
          <LogOut aria-hidden />
          Déconnexion
        </button>
      </div>
    </>
  );
};

/** Fixed column from `md`. Phones have the bottom bar and the menu of the top bar instead. */
export const SideNavigation = () => (
  <aside className="fixed inset-y-0 left-0 z-20 flex w-70 flex-col border-r bg-card">
    <NavigationContent />
  </aside>
);
