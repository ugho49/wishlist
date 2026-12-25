import type { RootState } from '../core/store';

import { useSelector } from 'react-redux';

const mapIsSignedIn = (state: RootState) => state.auth.accessToken !== undefined;

/** For the pages open to everyone, which offer more to the people signed in. */
export const useIsSignedIn = () => useSelector(mapIsSignedIn);
