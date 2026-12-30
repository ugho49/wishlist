import { Alert } from '../ui/alert';

type RefusedMailsAlertProps = {
  /** Refused so far, tried again by themselves. */
  waitingCount: number;
  /** Never left, over the last 7 days. */
  lostCount: number;
};

const mails = (count: number) => `${count} email${count > 1 ? 's' : ''}`;

/** Shown only when emails did not leave: over the quota of Resend, or refused for good. */
export const RefusedMailsAlert = ({ waitingCount, lostCount }: RefusedMailsAlertProps) => {
  if (waitingCount === 0 && lostCount === 0) return null;

  return (
    <Alert severity={lostCount > 0 ? 'error' : 'warning'} title="Des emails ne sont pas partis" className="mb-4">
      {waitingCount > 0 && (
        <p>
          <strong>{mails(waitingCount)}</strong> en attente : nouvel essai automatique, dans la semaine au plus tard.
        </p>
      )}
      {lostCount > 0 && (
        <p>
          <strong>{mails(lostCount)}</strong> {lostCount > 1 ? 'perdus' : 'perdu'} ces 7 derniers jours. Un code ou un
          lien de mot de passe n'attend pas le lendemain : il ne marcherait plus.
        </p>
      )}
    </Alert>
  );
};
