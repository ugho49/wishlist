import type { RootState } from '../../core/store';

import { Link, useRouterState } from '@tanstack/react-router';
import { ChevronRight, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useLogoutWithToast } from '../../hooks/useLogoutWithToast';
import { Avatar } from '../ui/avatar';
import { Dialog } from '../ui/dialog';
import { ThemePicker } from '../ui/theme-toggle';

const CARD_CLASSES =
  'flex w-full items-center gap-3 rounded-2xl border bg-card px-4 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring [&>svg]:size-5 [&>svg]:shrink-0';

/** Button of the top bar, and its window with what the bottom bar doesn't have: profile, theme, admin and logout. */
export const MobileAccountMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const isAdmin = useSelector((state: RootState) => state.auth.user?.isAdmin);
  const { pictureUrl, firstName, lastName, email } = useCurrentUser() ?? {};
  const pathname = useRouterState({ select: state => state.location.pathname });
  const logout = useLogoutWithToast();
  const close = () => setIsOpen(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: closes the window once the page has changed
  useEffect(close, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-label="Ouvrir le menu"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="group absolute bottom-1.5 left-[max(0.75rem,env(safe-area-inset-left))] flex h-11 items-center rounded-full text-brand-foreground focus-visible:outline-2 focus-visible:outline-white"
        onClick={() => setIsOpen(true)}
      >
        <span className="flex items-center gap-1.5 rounded-full bg-white/12 p-1 pl-2.5 transition-colors group-active:bg-white/25">
          <Menu aria-hidden className="size-5" />
          <Avatar src={pictureUrl} className="size-7" />
        </span>
      </button>

      <Dialog open={isOpen} onClose={close} title="Mon compte" size="sm" bodyClassName="flex flex-col gap-3">
        {/* Also closes from the page the link leads to */}
        <Link to="/user/profile" className={`${CARD_CLASSES} py-3`} onClick={close}>
          <Avatar src={pictureUrl} className="size-12" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-heading font-semibold">
              {firstName} {lastName}
            </span>
            <span className="block truncate text-muted-foreground text-sm">{email}</span>
            <span className="mt-0.5 block font-medium text-primary text-sm">Voir mon profil</span>
          </span>
          <ChevronRight aria-hidden className="text-muted-foreground" />
        </Link>

        <section className="rounded-2xl border bg-card p-3">
          <h3 className="mb-2 px-1 text-sm">Thème</h3>
          <ThemePicker className="[&>button]:h-10 max-sm:[&>button]:gap-1" />
        </section>

        {isAdmin ? (
          <Link to="/admin" className={`${CARD_CLASSES} min-h-13 font-medium`} onClick={close}>
            <ShieldCheck aria-hidden className="text-primary" />
            <span className="flex-1">Administration</span>
            <ChevronRight aria-hidden className="text-muted-foreground" />
          </Link>
        ) : null}

        <button
          type="button"
          className={`${CARD_CLASSES} min-h-13 font-medium text-destructive`}
          onClick={() => void logout()}
        >
          <LogOut aria-hidden />
          Déconnexion
        </button>
      </Dialog>
    </>
  );
};
