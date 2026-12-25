import { EmailLayout } from '../components/layout';
import { Panel, PanelRow, Paragraph, PrimaryButton, Strong, Title } from '../components/ui';

export interface WishlistReminderEmailProps {
  readonly eventTitle: string;
  readonly remindedBy: string;
  /** Days until the event: 0 on the day itself. */
  readonly daysLeft: number;
  /** The event page when the attendee has an account, the sign-up page otherwise. */
  readonly url: string;
  readonly hasAccount: boolean;
}

function countdown(daysLeft: number): { badge: string; label: string } {
  if (daysLeft <= 0) return { badge: 'Jour J', label: "C'est aujourd'hui" };
  if (daysLeft === 1) return { badge: 'J-1', label: "C'est demain" };
  return { badge: `J-${daysLeft}`, label: `Dans ${daysLeft} jours` };
}

export default function WishlistReminderEmail({
  eventTitle,
  remindedBy,
  daysLeft,
  url,
  hasAccount,
}: WishlistReminderEmailProps) {
  const { badge, label } = countdown(daysLeft);

  return (
    <EmailLayout genie="wishlist" preview={`${remindedBy} attend vos idées de cadeaux.`}>
      <Title>Et vous, qu'est-ce qui vous ferait plaisir ?</Title>
      <Paragraph>
        <Strong>{remindedBy}</Strong> attend votre liste.{' '}
        {hasAccount
          ? 'Deux ou trois idées suffisent pour commencer, vous pourrez en ajouter ensuite.'
          : "Créez d'abord votre compte, c'est gratuit, avec l'adresse qui a reçu ce mail : l'évènement vous y attendra."}
      </Paragraph>
      <Panel>
        <PanelRow badge={badge} badgeTone="gold" text={label} title={eventTitle} />
      </Panel>
      <PrimaryButton href={url}>{hasAccount ? 'Remplir ma liste' : 'Créer mon compte'}</PrimaryButton>
    </EmailLayout>
  );
}

WishlistReminderEmail.PreviewProps = {
  eventTitle: 'Noël en famille 2026',
  remindedBy: 'Marie Dupont',
  daysLeft: 12,
  url: 'https://wishlistapp.fr/events/preview',
  hasAccount: true,
} satisfies WishlistReminderEmailProps;
