import { EmailLayout } from '../components/layout';
import { Note, Paragraph, PrimaryButton, Strong, TextLink, Title } from '../components/ui';

export interface ResetPasswordEmailProps {
  readonly url: string;
}

export default function ResetPasswordEmail({ url }: ResetPasswordEmailProps) {
  return (
    <EmailLayout preview="Le lien est valable 15 minutes.">
      <Title>Choisissez un nouveau mot de passe</Title>
      <Paragraph>
        Vous avez demandé à changer le mot de passe de votre compte. Ce lien est valable <Strong>15 minutes</Strong>.
      </Paragraph>
      <PrimaryButton href={url}>Changer mon mot de passe</PrimaryButton>
      <Note>
        <Strong>Ce n'était pas vous ?</Strong> Ignorez ce mail, votre mot de passe ne change pas.
        <br />
        <br />
        Le bouton ne marche pas ? Copiez ce lien dans votre navigateur : <TextLink href={url}>{url}</TextLink>
      </Note>
    </EmailLayout>
  );
}

ResetPasswordEmail.PreviewProps = {
  url: 'https://wishlistapp.fr/reset-password?token=preview',
} satisfies ResetPasswordEmailProps;
