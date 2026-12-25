import { useState } from 'react';

import { focusMain } from '../components/common/PageMain';

/** Where the focus is, then the button of the menu around it: the items of a menu disappear with it. */
const focusTargets = () => {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return [];

  const menuButtonId = active.closest('[role="menu"]')?.getAttribute('aria-labelledby');
  const menuButton = menuButtonId ? document.getElementById(menuButtonId) : null;
  return menuButton ? [active, menuButton] : [active];
};

/**
 * Gives the focus back to what opened a window, once it is closed. Radix only does it for its own triggers, and our
 * windows are opened by a state.
 *
 * @returns the `onCloseAutoFocus` of a Radix content
 */
export const useReturnFocus = (open: boolean) => {
  const [wasOpen, setWasOpen] = useState(false);
  const [targets, setTargets] = useState<HTMLElement[]>([]);

  // While rendering: in an effect, a field of the window would already have the focus
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTargets(focusTargets());
  }

  return (event: Event) => {
    event.preventDefault();
    const isElsewhere = document.activeElement !== null && document.activeElement !== document.body;
    if (targets.length === 0 || isElsewhere) return;

    const target = targets.find(element => element.isConnected);
    if (target) target.focus({ preventScroll: true });
    // What was deleted can't have the focus back: the page does, rather than its very top
    else focusMain();
  };
};
