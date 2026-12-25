import type { ReactNode } from 'react';

import { hasContent } from '../../utils/cn';
import { Genie, type GenieVariant } from './Genie';
import { PageMain } from './PageMain';

export type GenieScreenProps = {
  /** Big line above the title, e.g. "404". */
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  genieVariant?: GenieVariant;
};

/** Full-page screen with the genie, for situations outside the normal layouts (404, maintenance). */
export const GenieScreen = ({ eyebrow, title, subtitle, action, genieVariant }: GenieScreenProps) => (
  <PageMain className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 py-8 text-center">
    <Genie variant={genieVariant} size={200} floating grounded />
    <div>
      {eyebrow ? <p className="font-bold font-heading text-6xl text-primary/35 leading-none">{eyebrow}</p> : null}
      <h1 className="mt-2 text-2xl leading-tight md:text-3xl">{title}</h1>
      {hasContent(subtitle) ? <p className="mx-auto mt-2 max-w-110 text-muted-foreground">{subtitle}</p> : null}
    </div>
    {action}
  </PageMain>
);
