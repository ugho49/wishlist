import { Link, Outlet } from '@tanstack/react-router';

import { ThemeToggle } from '../../../ui/theme-toggle';
import { Card } from '../../Card';
import { Logo } from '../../Logo';
import { PageMain } from '../../PageMain';

export const AnonymousContainerOutlet = () => (
  <div className="relative flex min-h-dvh flex-col items-center px-4 pt-14 pb-10 sm:justify-center sm:pt-10">
    <ThemeToggle className="absolute top-3 right-3 text-muted-foreground" />
    <PageMain className="flex w-full max-w-md flex-col items-center gap-7">
      <Link to="/" className="rounded-lg transition-transform hover:-translate-y-0.5">
        <Logo height={76} />
      </Link>
      <Card className="rounded-3xl p-5 shadow-lifted sm:p-8">
        <Outlet />
      </Card>
    </PageMain>
  </div>
);
