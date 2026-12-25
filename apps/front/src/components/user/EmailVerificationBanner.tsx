import { Link, useLocation } from '@tanstack/react-router';
import { MailCheck } from 'lucide-react';

import { useCurrentUser } from '../../hooks/useCurrentUser';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';

/** Reminds a new user of the code sent to their address, on every page until they type it. */
export const EmailVerificationBanner = () => {
  const user = useCurrentUser();
  const redirectUrl = useLocation({ select: location => location.href });

  if (!user || user.isEmailVerified) return null;

  return (
    <Alert
      // Not an alert: it would be read again on each page
      role="note"
      icon={<MailCheck aria-hidden />}
      className="mb-5 items-center"
      action={
        <Button asChild size="sm" variant="outline" className="shrink-0">
          <Link to="/verify-email" search={{ redirectUrl }}>
            Confirmer
          </Link>
        </Button>
      }
    >
      Confirmez votre adresse email pour voir vos invitations et réserver des cadeaux.
    </Alert>
  );
};
