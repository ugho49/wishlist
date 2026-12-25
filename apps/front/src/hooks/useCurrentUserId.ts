import type { RootState } from '../core/store';

import { useSelector } from 'react-redux';

const mapCurrentUserId = (state: RootState) => state.auth.user?.id;

/** Known as soon as the page opens, from the session: the rest of the profile (`useCurrentUser`) has to load. */
export const useCurrentUserId = () => useSelector(mapCurrentUserId);
