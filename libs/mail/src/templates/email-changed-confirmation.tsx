import { EmailLayout } from '../components/layout';
import { EmailAddress, Note, Panel, PanelRow, Paragraph, Strong, TextLink, Title } from '../components/ui';

export interface EmailChangedConfirmationEmailProps {
  readonly newEmail: string;
}

export default function EmailChangedConfirmationEmail({ newEmail }: EmailChangedConfirmationEmailProps) {
  return (
    <EmailLayout preview="Connectez-vous désormais avec la nouvelle.">
      <Title>Votre adresse a changé</Title>
      <Paragraph>
        Votre compte Wishlist n'utilise plus l'adresse qui reçoit ce mail. Connectez-vous désormais avec la nouvelle.
      </Paragraph>
      <Panel>
        <PanelRow icon="email" text="Nouvelle adresse" title={<EmailAddress>{newEmail}</EmailAddress>} />
      </Panel>
      <Note>
        <Strong>Ce n'était pas vous ?</Strong> Écrivez-nous vite à{' '}
        <TextLink href="mailto:contact@wishlistapp.fr">contact@wishlistapp.fr</TextLink> pour récupérer votre compte.
      </Note>
    </EmailLayout>
  );
}

EmailChangedConfirmationEmail.PreviewProps = {
  newEmail: 'nouvelle.adresse@example.com',
} satisfies EmailChangedConfirmationEmailProps;
