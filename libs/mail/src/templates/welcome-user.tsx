import { EmailLayout } from '../components/layout';
import { Panel, PanelRow, Paragraph, PrimaryButton, Title } from '../components/ui';

export interface WelcomeUserEmailProps {
  readonly mainUrl: string;
}

export default function WelcomeUserEmail({ mainUrl }: WelcomeUserEmailProps) {
  return (
    <EmailLayout genie="hello" preview="Votre compte est prêt. Par quoi on commence ?">
      <Title>Bienvenue sur Wishlist !</Title>
      <Paragraph>Votre compte est prêt. Par quoi on commence ?</Paragraph>
      <Panel>
        <PanelRow
          icon="start-secret-santa"
          text="Le tirage au sort, sans rien installer"
          title="Organiser un Secret Santa"
        />
        <PanelRow
          divided
          icon="start-list"
          text="Un lien, ouvert à tous vos invités"
          title="Partager une liste de mariage, de naissance…"
        />
        <PanelRow
          divided
          icon="start-event"
          text="Chacun sa liste, tout le monde se coordonne"
          title="Préparer Noël ou une fête à plusieurs"
        />
        <PanelRow
          divided
          icon="start-wishes"
          text="Pour les envoyer quand on vous les demande"
          title="Noter mes envies"
        />
      </Panel>
      <PrimaryButton href={mainUrl}>C'est parti</PrimaryButton>
    </EmailLayout>
  );
}

WelcomeUserEmail.PreviewProps = {
  mainUrl: 'https://wishlistapp.fr',
} satisfies WelcomeUserEmailProps;
