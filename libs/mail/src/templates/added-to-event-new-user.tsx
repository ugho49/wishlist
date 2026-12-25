import { EmailLayout } from '../components/layout';
import { Note, Panel, PanelRow, Paragraph, PrimaryButton, Title } from '../components/ui';

export interface AddedToEventNewUserEmailProps {
  readonly eventTitle: string;
  readonly registerUrl: string;
  readonly invitedBy: string;
}

export default function AddedToEventNewUserEmail({
  eventTitle,
  registerUrl,
  invitedBy,
}: AddedToEventNewUserEmailProps) {
  return (
    <EmailLayout genie="calendar" preview={`Rendez-vous sur Wishlist pour ${eventTitle}`}>
      <Title>{invitedBy} vous invite !</Title>
      <Paragraph>
        Sur Wishlist, chacun fait sa liste et réserve ses cadeaux pour les autres. Fini les doublons et les « tu veux
        quoi ? ».
      </Paragraph>
      <Panel>
        <PanelRow icon="event" text="On vous y attend" title={eventTitle} />
      </Panel>
      <PrimaryButton href={registerUrl}>Rejoindre l'évènement</PrimaryButton>
      <Note>
        Wishlist est gratuit. Créez votre compte avec l'adresse qui a reçu ce mail : l'évènement vous y attendra.
      </Note>
    </EmailLayout>
  );
}

AddedToEventNewUserEmail.PreviewProps = {
  eventTitle: 'Noël en famille 2026',
  registerUrl: 'https://wishlistapp.fr/register?invitation=preview',
  invitedBy: 'Marie Dupont',
} satisfies AddedToEventNewUserEmailProps;
