import { Check, Copy, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { trackUsage } from '../../core/usage/usage-tracking';
import { useToast } from '../../hooks/useToast';
import { Button } from '../ui/button';

const COPIED_DURATION_MS = 2000;

export type ShareLinkProps = {
  url: string;
  /** What the message sent with the link says. */
  text: string;
};

/** A link to send around: the share sheet of the phone where there is one, and always a copy button. */
export const ShareLink = ({ url, text }: ShareLinkProps) => {
  const { addToast } = useToast();
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator.share === 'function';

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_DURATION_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      trackUsage('link_shared', { method: 'copy' });
    } catch {
      addToast({ message: 'Copie impossible : sélectionnez le lien pour le copier', variant: 'error' });
    }
  };

  // Closing the share sheet rejects too: nothing to say then
  const share = () =>
    navigator.share({ text, url }).then(
      () => trackUsage('link_shared', { method: 'share_sheet' }),
      () => undefined,
    );

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 select-all truncate rounded-xl border border-dashed bg-muted px-3.5 py-2.5 text-muted-foreground text-sm">
        {url.replace(/^https?:\/\//, '')}
      </p>
      <div className="flex gap-2">
        <Button variant={canShare ? 'outline' : 'primary'} className="flex-1" onClick={() => void copy()}>
          {copied ? <Check /> : <Copy />}
          {copied ? 'Lien copié' : 'Copier'}
        </Button>
        {canShare ? (
          <Button className="flex-1" onClick={() => void share()}>
            <Share2 />
            Partager
          </Button>
        ) : null}
      </div>
    </div>
  );
};
