import { EmailLayout } from '../components/layout';
import { Note, Panel, PanelRow, Paragraph, PrimaryButton, TextLink, Title } from '../components/ui';

export interface BirthdayReminderEmailProps {
  readonly firstName: string;
  readonly createEventUrl: string;
  readonly createWishlistUrl: string;
}

export default function BirthdayReminderEmail({
  firstName,
  createEventUrl,
  createWishlistUrl,
}: BirthdayReminderEmailProps) {
  return (
    <EmailLayout genie="hello" preview="C'est le bon moment pour noter vos idées de cadeaux.">
      <Title>Bientôt votre anniversaire, {firstName} !</Title>
      <Paragraph>
        Créez l'évènement, invitez vos proches et notez ce qui vous ferait plaisir. Ils auront le temps de s'organiser.
      </Paragraph>
      <Panel>
        <PanelRow badge="J-30" badgeTone="gold" text="Dans 30 jours" title="Votre anniversaire" />
      </Panel>
      <PrimaryButton href={createEventUrl}>Préparer mon anniversaire</PrimaryButton>
      <Note>
        L'évènement existe déjà ? <TextLink href={createWishlistUrl}>Créez votre liste</TextLink>
      </Note>
    </EmailLayout>
  );
}

BirthdayReminderEmail.PreviewProps = {
  firstName: 'Marie',
  createEventUrl: 'https://wishlistapp.fr/events/new',
  createWishlistUrl: 'https://wishlistapp.fr/wishlists/new',
} satisfies BirthdayReminderEmailProps;
