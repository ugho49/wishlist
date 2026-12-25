import type { RootState } from '../../core/store';

import { Link } from '@tanstack/react-router';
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
        className="absolute right-[max(0.5rem,env(safe-area-inset-right))] bottom-1.5 flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
        onClick={() => dispatch(openDrawer())}
      >
        <Avatar src={pictureUrl} className="size-8 ring-2 ring-white/40" />
      </button>
    </header>
  );
};
