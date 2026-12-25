import { EmailLayout } from '../components/layout';
import { Panel, PanelRow, Paragraph, PrimaryButton, Title } from '../components/ui';

export interface AddedToEventEmailProps {
  readonly eventTitle: string;
  readonly eventUrl: string;
  readonly invitedBy: string;
}

export default function AddedToEventEmail({ eventTitle, eventUrl, invitedBy }: AddedToEventEmailProps) {
  return (
    <EmailLayout genie="calendar" preview={`Rendez-vous sur Wishlist pour ${eventTitle}`}>
      <Title>{invitedBy} vous invite !</Title>
      <Paragraph>
        Vous participez à un nouvel évènement. Faites votre liste, regardez celles des autres et réservez vos cadeaux.
      </Paragraph>
      <Panel>
        <PanelRow icon="event" text="Vous y participez" title={eventTitle} />
      </Panel>
      <PrimaryButton href={eventUrl}>Voir l'évènement</PrimaryButton>
    </EmailLayout>
  );
}

AddedToEventEmail.PreviewProps = {
  eventTitle: 'Noël en famille 2026',
  eventUrl: 'https://wishlistapp.fr/events/preview',
  invitedBy: 'Marie Dupont',
} satisfies AddedToEventEmailProps;
