import { EmailLayout } from '../components/layout';
import {
  EmailAddress,
  Note,
  Panel,
  PanelRow,
  Paragraph,
  PrimaryButton,
  Strong,
  TextLink,
  Title,
} from '../components/ui';

export interface ConfirmEmailChangeEmailProps {
  readonly url: string;
  readonly newEmail: string;
}

export default function ConfirmEmailChangeEmail({ url, newEmail }: ConfirmEmailChangeEmailProps) {
  return (
    <EmailLayout preview="Le lien est valable 15 minutes.">
      <Title>Confirmez votre nouvelle adresse</Title>
      <Paragraph>
        Encore un clic et votre compte Wishlist passe sur cette adresse. Ce lien est valable <Strong>15 minutes</Strong>
        .
      </Paragraph>
      <Panel>
        <PanelRow icon="email" text="Nouvelle adresse" title={<EmailAddress>{newEmail}</EmailAddress>} />
      </Panel>
      <PrimaryButton href={url}>Confirmer cette adresse</PrimaryButton>
      <Note>
        <Strong>Ce n'était pas vous ?</Strong> Ignorez ce mail, rien ne change.
        <br />
        <br />
        Le bouton ne marche pas ? Copiez ce lien dans votre navigateur : <TextLink href={url}>{url}</TextLink>
      </Note>
    </EmailLayout>
  );
}

ConfirmEmailChangeEmail.PreviewProps = {
  url: 'https://wishlistapp.fr/confirm-email?token=preview',
  newEmail: 'nouvelle.adresse@example.com',
} satisfies ConfirmEmailChangeEmailProps;
