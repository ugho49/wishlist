import type { RootState } from '../../core/store';

import { Link } from '@tanstack/react-router';
import { Menu } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';

import { openDrawer } from '../../core/store/features/drawerSlice';
import { Avatar } from '../ui/avatar';
import { Logo } from './Logo';

export const MobileTopBar = () => {
  const dispatch = useDispatch();
  const isDrawerOpen = useSelector((state: RootState) => state.drawer.isOpen);
  const pictureUrl = useSelector((state: RootState) => state.userProfile.pictureUrl);

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center justify-center bg-brand pt-[env(safe-area-inset-top)] md:hidden">
      <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-white">
        <Logo variant="wordmark" tone="dark" height={28} />
      </Link>
      <button
        type="button"
        aria-label="Ouvrir le menu"
        aria-haspopup="dialog"
        aria-expanded={isDrawerOpen}
        className="group absolute bottom-1.5 left-[max(0.75rem,env(safe-area-inset-left))] flex h-11 items-center rounded-full text-brand-foreground focus-visible:outline-2 focus-visible:outline-white"
        onClick={() => dispatch(openDrawer())}
      >
        <span className="flex items-center gap-1.5 rounded-full bg-white/12 p-1 pl-2.5 transition-colors group-active:bg-white/25">
          <Menu aria-hidden className="size-5" />
          <Avatar src={pictureUrl} className="size-7" />
        </span>
      </button>
    </header>
  );
};
