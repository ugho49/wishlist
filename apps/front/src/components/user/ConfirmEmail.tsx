import type { PropsWithChildren } from 'react';
import type { ButtonProps } from '../ui/button';

import { Link, useLocation } from '@tanstack/react-router';
import { MailCheck } from 'lucide-react';

import { Alert } from '../ui/alert';
import { Button } from '../ui/button';

/** Leads to the code sent to their address, then back to this page. */
export const ConfirmEmailButton = ({ children = 'Confirmer mon adresse', ...props }: Omit<ButtonProps, 'asChild'>) => {
  const redirectUrl = useLocation({ select: location => location.href });

  return (
    <Button asChild {...props}>
      <Link to="/verify-email" search={{ redirectUrl }}>
        {children}
      </Link>
    </Button>
  );
};

/** In place of what emails other people, until the address is confirmed. */
export const ConfirmEmailNotice = ({ children }: PropsWithChildren) => (
  <Alert role="note" icon={<MailCheck aria-hidden />}>
    <p>{children}</p>
    <ConfirmEmailButton size="sm" variant="outline" className="mt-2.5" />
  </Alert>
);
