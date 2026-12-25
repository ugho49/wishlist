import { EmailLayout } from '../components/layout';
import { Code, Note, Paragraph, PrimaryButton, Strong, Title } from '../components/ui';

export interface VerifyEmailEmailProps {
  readonly code: string;
  readonly url: string;
}

export default function VerifyEmailEmail({ code, url }: VerifyEmailEmailProps) {
  return (
    <EmailLayout preview="Saisissez-le dans Wishlist, il est valable 1 heure.">
      <Title>Confirmez votre adresse</Title>
      <Paragraph>
        Saisissez ce code dans Wishlist pour retrouver les invitations envoyées à cette adresse. Il est valable{' '}
        <Strong>1 heure</Strong>.
      </Paragraph>
      <Code>{code}</Code>
      <PrimaryButton href={url}>Confirmer mon adresse</PrimaryButton>
      <Note>
        <Strong>Ce n'était pas vous ?</Strong> Quelqu'un s'est inscrit avec votre adresse, sans doute par erreur.
        Ignorez ce mail et ne donnez ce code à personne : sans lui, vos invitations restent les vôtres.
      </Note>
    </EmailLayout>
  );
}

VerifyEmailEmail.PreviewProps = {
  code: '204817',
  url: 'https://wishlistapp.fr/verify-email?code=204817',
} satisfies VerifyEmailEmailProps;
