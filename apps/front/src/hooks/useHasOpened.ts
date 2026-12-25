import { useState } from 'react';

/**
 * True from the first opening on, for a window that is only mounted then: a list has a hundred cards, and each one has
 * its own. It stays mounted once closed, to finish its animation.
 */
export const useHasOpened = (open: boolean): boolean => {
  const [hasOpened, setHasOpened] = useState(open);
  if (open && !hasOpened) setHasOpened(true);
  return open || hasOpened;
};
