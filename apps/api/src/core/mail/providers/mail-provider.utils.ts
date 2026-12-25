import { render } from '@wishlist/mail';

import { mapPayloadToEmail } from '../mail.mapper';
import { type MailPayload, MailSender } from '../mail.type';

export const getMailPayloadFromMailOptions = async (
  options: MailPayload,
): Promise<{ readonly from: string; readonly html: string; readonly headers: Record<string, string> }> => {
  const html = await render(mapPayloadToEmail(options));

  return { from: MailSender.CONTACT, html, headers: unsubscribeHeaders(options) };
};

/**
 * Lets the mailbox show its own « Se désabonner » button, that opens our page. No one-click variant: it needs an
 * endpoint that answers a plain POST.
 */
const unsubscribeHeaders = ({ footer }: MailPayload): Record<string, string> => {
  const url = footer?.audience === 'guest' ? footer.removeUrl : footer?.unsubscribeUrl;
  return url ? { 'List-Unsubscribe': `<${url}>` } : {};
};
