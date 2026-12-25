import { Img, Link } from 'react-email';

import { EmailLayout } from '../components/layout';
import { Panel, PanelDetail, Paragraph, PrimaryButton, Strong, Title } from '../components/ui';
import * as styles from '../styles';

export interface SecretSantaDrawEmailProps {
  readonly eventTitle: string;
  readonly eventUrl: string;
  readonly budget?: string;
  readonly description?: string;
  /** Organized on its own: the email never mentions an event */
  readonly isStandalone?: boolean;
}

export default function SecretSantaDrawEmail({
  eventTitle,
  eventUrl,
  budget,
  description,
  isStandalone = false,
}: SecretSantaDrawEmailProps) {
  return (
    <EmailLayout
      illustration={
        <Link href={eventUrl} style={{ display: 'block' }}>
          {/* The bauble of the reveal (apps/front, components/secret-santa/reveal): its snow becomes the card */}
          <Img
            alt="Une boule de Noël qui cache un nom"
            src={`${styles.assetsBaseUrl}/secret-santa-draw.jpg`}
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
      preview="Une boule de Noël cache le nom de la personne à gâter."
    >
      <Title>Qui se cache dans la boule ?</Title>
      <Paragraph>
        Le tirage de <Strong>{eventTitle}</Strong> est fait.{' '}
        {isStandalone ? 'Ouvrez le vôtre' : "Allez sur l'évènement"} pour découvrir à qui vous offrez un cadeau. Et
        chut, c'est un secret !
      </Paragraph>
      {budget || description ? (
        <Panel>
          {budget ? <PanelDetail label="Budget maximum">{budget}</PanelDetail> : null}
          {description ? (
            <PanelDetail divided={Boolean(budget)} label="Description">
              {description}
            </PanelDetail>
          ) : null}
        </Panel>
      ) : null}
      <PrimaryButton href={eventUrl}>Découvrir mon tirage</PrimaryButton>
    </EmailLayout>
  );
}

SecretSantaDrawEmail.PreviewProps = {
  eventTitle: 'Noël en famille 2026',
  eventUrl: 'https://wishlistapp.fr/events/preview',
  budget: '30,00 €',
  description: 'Cadeaux faits maison appréciés',
} satisfies SecretSantaDrawEmailProps;
