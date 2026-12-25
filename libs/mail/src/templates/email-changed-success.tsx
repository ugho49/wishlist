import { EmailLayout } from '../components/layout';
import { EmailAddress, Panel, PanelRow, Paragraph, Title } from '../components/ui';

export interface EmailChangedSuccessEmailProps {
  readonly email: string;
}

export default function EmailChangedSuccessEmail({ email }: EmailChangedSuccessEmailProps) {
  return (
    <EmailLayout preview="Vos listes et vos évènements n'ont pas bougé.">
      <Title>C'est noté, on vous écrit ici</Title>
      <Paragraph>
        Connectez-vous désormais avec cette adresse, elle recevra aussi vos notifications. Vos listes et vos évènements
        n'ont pas bougé.
      </Paragraph>
      <Panel>
        <PanelRow icon="email" text="Votre adresse" title={<EmailAddress>{email}</EmailAddress>} />
      </Panel>
    </EmailLayout>
  );
}

EmailChangedSuccessEmail.PreviewProps = {
  email: 'nouvelle.adresse@example.com',
} satisfies EmailChangedSuccessEmailProps;
