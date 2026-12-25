import type { ReactNode } from 'react';

import { Button } from '../ui/button';

export type FabAutoGrowProps = {
  onClick?: () => void;
  label: string;
  icon: ReactNode;
};

/** Main action of a list screen, floating above the mobile navigation. */
export const FabAutoGrow = ({ onClick, label, icon }: FabAutoGrowProps) => (
  <Button
    size="lg"
    onClick={onClick}
    className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(var(--bottom-nav-space)+0.75rem)] z-20 rounded-full shadow-lifted md:right-8 md:bottom-8"
  >
    {icon}
    {label}
  </Button>
);
