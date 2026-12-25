import { Img, Link } from 'react-email';

import { EmailLayout } from '../components/layout';
import { Note, Panel, PanelRow, Paragraph, PrimaryButton, TextLink, Title } from '../components/ui';
import * as styles from '../styles';

export interface NewsEmailProps {
  readonly appUrl: string;
  readonly publicListUrl: string;
  readonly secretSantaUrl: string;
  /** Left out when the server sends no push. */
  readonly notificationsUrl?: string;
  readonly termsUrl: string;
  readonly privacyUrl: string;
}

/** What is new in the app: the edition of December 2026, sent by apps/api/src/scripts/send-news. */
export default function NewsEmail({
  appUrl,
  publicListUrl,
  secretSantaUrl,
  notificationsUrl,
  termsUrl,
  privacyUrl,
}: NewsEmailProps) {
  return (
    <EmailLayout
      illustration={
        <Link href={appUrl} style={{ display: 'block' }}>
          <Img
            alt="Le nouveau Wishlist sur trois téléphones"
            src={`${styles.assetsBaseUrl}/news-2026-12.jpg`}
            style={{
              backgroundColor: styles.colors.night,
              color: styles.colors.primaryForeground,
              height: 'auto',
              width: '100%',
            }}
            width="560"
          />
        </Link>
      }
      preview="Des listes à partager par un lien, un Secret Santa sans évènement et un mode sombre."
    >
      <Title>Un tout nouveau Wishlist</Title>
      <Paragraph>
        Nous avons redessiné chaque page, pour le téléphone d'abord. Vos listes, vos évènements et vos réservations
        n'ont pas bougé. Et vous pouvez en faire plus :
      </Paragraph>
      <Panel>
        <PanelRow
          icon="start-list"
          text={
            <>
              Mariage, naissance, anniversaire : vos proches la voient sans créer de compte.
              <br />
              <TextLink href={publicListUrl}>Créer une liste à partager</TextLink>
            </>
          }
          title="Une liste à partager par un simple lien"
        />
        <PanelRow
          divided
          icon="start-secret-santa"
          text={
            <>
              Plus besoin d'évènement : invitez, lancez le tirage, et une boule de Noël révèle à chacun qui gâter.
              <br />
              <TextLink href={secretSantaUrl}>Organiser un Secret Santa</TextLink>
            </>
          }
          title="Un Secret Santa en deux minutes"
        />
        {notificationsUrl ? (
          <PanelRow
            divided
            icon="news-push"
            text={
              <>
                Un tirage, une invitation, un nouveau souhait : à vous de choisir ce qui arrive par mail ou sur votre
                appareil.
                <br />
                <TextLink href={notificationsUrl}>Choisir mes notifications</TextLink>
              </>
            }
            title="Des notifications sur votre téléphone"
          />
        ) : null}
        <PanelRow
          divided
          icon="news-look"
          text="Clair, sombre, ou comme votre téléphone : le choix est dans le menu."
          title="Un mode sombre"
        />
      </Panel>
      <PrimaryButton href={appUrl}>Découvrir le nouveau Wishlist</PrimaryButton>
      <Note>
        Nos <TextLink href={termsUrl}>conditions d'utilisation</TextLink> et notre{' '}
        <TextLink href={privacyUrl}>politique de confidentialité</TextLink> ont changé aussi. Votre adresse email n'est
        plus montrée qu'aux organisateurs de vos évènements, vous pouvez supprimer votre compte depuis votre profil, et
        il faut désormais avoir 15 ans pour en créer un.
      </Note>
    </EmailLayout>
  );
}

NewsEmail.PreviewProps = {
  appUrl: 'https://wishlistapp.fr',
  publicListUrl: 'https://wishlistapp.fr/lists/new',
  secretSantaUrl: 'https://wishlistapp.fr/secret-santas/new',
  notificationsUrl: 'https://wishlistapp.fr/user/profile?tab=notifications',
  termsUrl: 'https://wishlistapp.fr/terms',
  privacyUrl: 'https://wishlistapp.fr/privacy',
} satisfies NewsEmailProps;
