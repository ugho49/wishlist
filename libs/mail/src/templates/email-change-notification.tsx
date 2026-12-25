import { EmailLayout } from '../components/layout';
import { EmailAddress, Note, Panel, PanelRow, Paragraph, Strong, Title } from '../components/ui';

export interface EmailChangeNotificationEmailProps {
  readonly newEmail: string;
}

export default function EmailChangeNotificationEmail({ newEmail }: EmailChangeNotificationEmailProps) {
  return (
    <EmailLayout preview="Rien ne change tant que la nouvelle adresse n'est pas confirmée.">
      <Title>Vous changez d'adresse ?</Title>
      <Paragraph>
        Une nouvelle adresse a été demandée pour votre compte Wishlist. Nous venons d'y envoyer un lien de confirmation
        : tant qu'il n'est pas ouvert, rien ne change.
      </Paragraph>
      <Panel>
        <PanelRow icon="email" text="Adresse demandée" title={<EmailAddress>{newEmail}</EmailAddress>} />
      </Panel>
      <Note>
        <Strong>Ce n'était pas vous ?</Strong> Quelqu'un a peut-être accès à votre compte : changez vite votre mot de
        passe.
      </Note>
    </EmailLayout>
  );
}

EmailChangeNotificationEmail.PreviewProps = {
  newEmail: 'nouvelle.adresse@example.com',
} satisfies EmailChangeNotificationEmailProps;
