import { Section, Text } from 'react-email';

import { EmailLayout } from '../components/layout';
import { ButtonFallback, Callout, ContentSection, Heading, Paragraph, PrimaryButton } from '../components/ui';
import * as styles from '../styles';

export interface SecretSantaInvitationEmailProps {
  readonly title: string;
  readonly date: string;
  readonly url: string;
  readonly invitedBy: string;
}

export default function SecretSantaInvitationEmail({ title, date, url, invitedBy }: SecretSantaInvitationEmailProps) {
  return (
    <EmailLayout preview={`${invitedBy} vous invite à son Secret Santa`} genie="santa">
      <ContentSection>
        <Heading>🎅 Vous participez à un Secret Santa !</Heading>
        <Paragraph style={{ margin: 0 }}>
          <b>{invitedBy}</b> vous a ajouté(e) à son Secret Santa :
        </Paragraph>
      </ContentSection>

      <Callout background={styles.palette.success.background}>
        <Text
          style={{
            ...styles.calloutTitle(styles.palette.success.text),
            fontSize: '22px',
            lineHeight: '28px',
            margin: '0 0 8px 0',
          }}
        >
          {title}
        </Text>
        <Text style={{ ...styles.calloutText(styles.palette.success.text), margin: 0 }}>
          Échange des cadeaux le {date}
        </Text>
      </Callout>

      <ContentSection style={{ padding: '25px 30px 20px 30px' }}>
        <Text style={styles.sectionTitle}>Comment ça se passe ?</Text>
        <Text style={styles.listItem}>
          <span style={styles.accent}>1.</span> Le tirage au sort désigne à qui vous offrez un cadeau
        </Text>
        <Text style={styles.listItem}>
          <span style={styles.accent}>2.</span> Vous recevez le résultat par email, sans rien avoir à faire
        </Text>
        <Text style={{ ...styles.listItem, margin: 0 }}>
          <span style={styles.accent}>3.</span> Vous pouvez déjà ajouter quelques envies pour aider la personne qui vous
          tirera au sort
        </Text>
      </ContentSection>

      <Section style={styles.buttonSection}>
        <PrimaryButton href={url}>Voir le Secret Santa</PrimaryButton>
        <ButtonFallback href={url} />
      </Section>
    </EmailLayout>
  );
}

SecretSantaInvitationEmail.PreviewProps = {
  title: 'Noël entre collègues',
  date: 'jeudi 24 décembre 2026',
  url: 'https://wishlistapp.fr/secret-santas/join/preview',
  invitedBy: 'Marie Dupont',
} satisfies SecretSantaInvitationEmailProps;
