import type { PropsWithChildren, ReactNode } from 'react';

import { Card } from '../common/Card';
import { PageMain } from '../common/PageMain';

type StatusScreenProps = PropsWithChildren<{
  icon: ReactNode;
  title: string;
  action?: ReactNode;
}>;

/** A page of one card, for a link opened from an email. */
export const StatusScreen = ({ icon, title, action, children }: StatusScreenProps) => (
  <PageMain className="flex min-h-dvh items-center justify-center p-4">
    <Card className="flex max-w-md flex-col items-center gap-4 p-6 text-center md:p-8">
      {icon}
      <h1 className="text-2xl leading-tight">{title}</h1>
      <div className="flex w-full flex-col gap-2 break-words text-muted-foreground text-sm leading-relaxed">
        {children}
      </div>
      {action}
    </Card>
  </PageMain>
);
