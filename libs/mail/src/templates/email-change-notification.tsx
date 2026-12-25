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

export interface EmailChangeNotificationEmailProps {
  readonly newEmail: string;
  readonly refuseUrl: string;
}

export default function EmailChangeNotificationEmail({ newEmail, refuseUrl }: EmailChangeNotificationEmailProps) {
  return (
    <EmailLayout preview="Si c'est bien vous, vous n'avez rien à faire ici.">
      <Title>Vous changez d'adresse ?</Title>
      <Paragraph>
        Une nouvelle adresse a été demandée pour votre compte Wishlist. Nous venons d'y envoyer un lien de confirmation
        : tant qu'il n'est pas ouvert, rien ne change.
      </Paragraph>
      <Panel>
        <PanelRow icon="email" text="Adresse demandée" title={<EmailAddress>{newEmail}</EmailAddress>} />
      </Panel>
      <Paragraph>
        <Strong>Ce n'était pas vous ?</Strong> Quelqu'un a accès à votre compte. Annulez vite ce changement, puis
        choisissez un nouveau mot de passe.
      </Paragraph>
      <PrimaryButton href={refuseUrl}>Annuler ce changement</PrimaryButton>
      <Note>
        Le bouton ne marche pas ? Copiez ce lien dans votre navigateur :{' '}
        <TextLink href={refuseUrl}>{refuseUrl}</TextLink>
      </Note>
    </EmailLayout>
  );
}

EmailChangeNotificationEmail.PreviewProps = {
  newEmail: 'nouvelle.adresse@example.com',
  refuseUrl: 'https://wishlistapp.fr/refuse-email-change?token=preview',
} satisfies EmailChangeNotificationEmailProps;
