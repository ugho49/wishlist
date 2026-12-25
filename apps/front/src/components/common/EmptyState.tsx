import type { ReactNode } from 'react';

import { cn, hasContent } from '../../utils/cn';
import { Genie, type GenieVariant } from './Genie';

const GENIE_SIZE = 150;

export type EmptyStateProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Buttons shown under the text. */
  actions?: ReactNode;
  /** What the genie is doing, to match the situation. */
  genieVariant?: GenieVariant;
  className?: string;
};

/** Empty, not-found and "nothing yet" screens, with the floating genie. */
export const EmptyState = ({ title, subtitle, actions, genieVariant, className }: EmptyStateProps) => (
  <div className={cn('flex animate-fade-in-up flex-col items-center gap-4 px-4 text-center', className)}>
    <Genie variant={genieVariant} size={GENIE_SIZE} floating grounded />
    <div>
      <h2 className="text-foreground text-xl leading-snug">{title}</h2>
      {hasContent(subtitle) ? (
        <p className="mx-auto mt-1.5 max-w-105 text-muted-foreground text-sm leading-relaxed">{subtitle}</p>
      ) : null}
    </div>
    {hasContent(actions) ? <div className="mt-1 flex flex-wrap justify-center gap-3">{actions}</div> : null}
  </div>
);
