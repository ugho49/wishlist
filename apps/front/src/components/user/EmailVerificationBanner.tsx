import { MailCheck } from 'lucide-react';

import { useMustConfirmEmail } from '../../hooks/useMustConfirmEmail';
import { Alert } from '../ui/alert';
import { ConfirmEmailButton } from './ConfirmEmail';

/** Reminds a new user of the code sent to their address, on every page until they type it. */
export const EmailVerificationBanner = () => {
  const mustConfirmEmail = useMustConfirmEmail();

  if (!mustConfirmEmail) return null;

  return (
    <Alert
      // Not an alert: it would be read again on each page
      role="note"
      icon={<MailCheck aria-hidden />}
      className="mb-5 items-center"
      action={
        <ConfirmEmailButton size="sm" variant="outline" className="shrink-0">
          Confirmer
        </ConfirmEmailButton>
      }
    >
      Confirmez votre adresse email pour inviter vos proches, voir vos invitations et réserver des cadeaux.
    </Alert>
  );
};
