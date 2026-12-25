import type { ReactElement, ReactNode } from 'react';

import { Body, Column, Container, Head, Html, Img, Preview, Row, Section, Text } from 'react-email';

import * as styles from '../styles';

/** Displayed width of each genie, all 118px tall. The tail is cut so that it rises out of the card. */
const GENIE_WIDTHS = { calendar: 127, hello: 140, lost: 117, wishlist: 136 } as const;
const GENIE_HEIGHT = 118;

export type EmailGenie = keyof typeof GENIE_WIDTHS;

interface EmailLayoutProps {
  /** Short text shown in the inbox after the subject: completes it, never repeats it. */
  readonly preview: string;
  /** Genie rising out of the card. Left out of the security emails. */
  readonly genie?: EmailGenie;
  /** Illustration across the card, in place of the genie, on its own night header. */
  readonly illustration?: ReactElement;
  readonly children: ReactNode;
}

/** Shell of every email: brand header, one card, footer. Templates only give the content of the card. */
export function EmailLayout({ preview, genie, illustration, children }: EmailLayoutProps) {
  return (
    <Html lang="fr">
      <Head>
        <meta content="light dark" name="color-scheme" />
        <meta content="light dark" name="supported-color-schemes" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter:wght@400;600&display=swap"
          rel="stylesheet"
        />
        {/* Apart from each other: Gmail drops a whole style tag when one rule in it is unknown */}
        <style>{styles.mobileStyles}</style>
        <style>{styles.darkStyles}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body className="d-page" lang="fr" style={styles.page}>
        <Container style={styles.container}>
          <Section style={{ ...styles.header, ...(illustration ? { backgroundColor: styles.colors.night } : {}) }}>
            <Row>
              <Column
                style={{ padding: genie ? '0 0 0 28px' : '22px 28px', textAlign: illustration ? 'center' : 'left' }}
              >
                <Img
                  alt="Wishlist"
                  height="33"
                  src={`${styles.assetsBaseUrl}/wordmark-white.png`}
                  style={styles.wordmark}
                  width="110"
                />
              </Column>
              {genie ? (
                <Column align="right" style={{ padding: '16px 28px 0 0', verticalAlign: 'bottom' }}>
                  <Img
                    alt=""
                    height={GENIE_HEIGHT}
                    src={`${styles.assetsBaseUrl}/header-genie-${genie}.png`}
                    width={GENIE_WIDTHS[genie]}
                  />
                </Column>
              ) : null}
            </Row>
          </Section>
          {illustration}
          <Section className="d-card" style={styles.card}>
            <Row>
              <Column className="m-card" style={styles.cardContent}>
                {children}
              </Column>
            </Row>
          </Section>
          <Text className="d-text" style={styles.footer}>
            Wishlist, partagez vos souhaits avec simplicité.
            <br />
            Mail automatique, merci de ne pas y répondre.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
