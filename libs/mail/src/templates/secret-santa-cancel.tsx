import { EmailLayout } from '../components/layout';
import { Paragraph, PrimaryButton, Strong, Title } from '../components/ui';

export interface SecretSantaCancelEmailProps {
  readonly eventTitle: string;
  readonly eventUrl: string;
}

export default function SecretSantaCancelEmail({ eventTitle, eventUrl }: SecretSantaCancelEmailProps) {
  return (
    <EmailLayout genie="lost" preview="Votre tirage ne compte plus, inutile de chercher un cadeau.">
      <Title>Le Secret Santa est annulé</Title>
      <Paragraph>
        Le tirage de <Strong>{eventTitle}</Strong> ne compte plus : vous n'avez pas de cadeau à prévoir pour la personne
        que vous aviez tirée.
      </Paragraph>
      <Paragraph>Si un nouveau tirage est lancé, on vous préviendra.</Paragraph>
      <PrimaryButton href={eventUrl}>Voir où on en est</PrimaryButton>
    </EmailLayout>
  );
}

SecretSantaCancelEmail.PreviewProps = {
  eventTitle: 'Noël en famille 2026',
  eventUrl: 'https://wishlistapp.fr/events/preview',
} satisfies SecretSantaCancelEmailProps;
