import type { ReactNode } from 'react';

import { Button, Column, Img, Link, Row, Section, Text } from 'react-email';

import * as styles from '../styles';

interface WithChildren {
  readonly children: ReactNode;
}

/** The news of the email, in a few words. One per email. */
export function Title({ children }: WithChildren) {
  return (
    <Text className="d-title m-title" style={styles.title}>
      {children}
    </Text>
  );
}

export function Paragraph({ children }: WithChildren) {
  return (
    <Text className="d-text" style={styles.paragraph}>
      {children}
    </Text>
  );
}

/** A name or a date that stands out in a sentence. */
export function Strong({ children }: WithChildren) {
  return (
    <span className="d-title" style={styles.strong}>
      {children}
    </span>
  );
}

export function TextLink({ href, children }: WithChildren & { readonly href: string }) {
  return (
    <Link className="d-link" href={href} style={styles.link}>
      {children}
    </Link>
  );
}

/** What there is to do. One per email. */
export function PrimaryButton({ href, children }: WithChildren & { readonly href: string }) {
  return (
    <Section style={{ padding: '8px 0 4px' }}>
      <Button className="d-button m-button" href={href} style={styles.button}>
        {children}
      </Button>
    </Section>
  );
}

/** Small print under a line, at the end of the card. */
export function Note({ children }: WithChildren) {
  return (
    <Text className="d-text d-border" style={styles.note}>
      {children}
    </Text>
  );
}

/** The bordered block that holds what the email is about, one `PanelRow` per thing. */
export function Panel({ children }: WithChildren) {
  return (
    <Section className="d-border" style={styles.panel}>
      {children}
    </Section>
  );
}

/** A code to type in the app, easy to read and to copy. */
export function Code({ children }: WithChildren) {
  return (
    <Text className="d-title d-border" style={styles.code}>
      {children}
    </Text>
  );
}

/** Icon tiles of apps/front/public/email (icon-*.png). */
export type EmailIcon =
  | 'email'
  | 'event'
  | 'list'
  | 'news-look'
  | 'news-push'
  | 'start-event'
  | 'start-list'
  | 'start-secret-santa'
  | 'start-wishes';

interface PanelRowProps {
  readonly icon?: EmailIcon;
  /** A few characters in place of the icon: « J-12 », « +2 ». */
  readonly badge?: string;
  /** `gold` for what comes soon. */
  readonly badgeTone?: 'default' | 'gold';
  readonly title: ReactNode;
  readonly text?: ReactNode;
  /** Line that separates it from the row above. */
  readonly divided?: boolean;
}

export function PanelRow({ icon, badge, badgeTone = 'default', title, text, divided = false }: PanelRowProps) {
  const line = divided ? { borderTop: `1px solid ${styles.colors.border}` } : {};
  const gold = badgeTone === 'gold';

  return (
    <Row>
      {icon ? (
        <Column className="d-border" style={{ ...line, padding: '14px 0', width: '62px' }}>
          <Img alt="" height="48" src={`${styles.assetsBaseUrl}/icon-${icon}.png`} width="48" />
        </Column>
      ) : null}
      {badge ? (
        <Column className="d-border" style={{ ...line, padding: '14px 0', width: '74px' }}>
          <div
            className={gold ? 'd-tile-gold' : 'd-tile'}
            style={{
              ...styles.tile,
              backgroundColor: gold ? styles.colors.gold : styles.colors.accent,
              color: gold ? styles.colors.goldForeground : styles.colors.primary,
            }}
          >
            {badge}
          </div>
        </Column>
      ) : null}
      <Column className="d-border" style={{ ...line, padding: '14px 0' }}>
        <Text className="d-title" style={styles.rowTitle}>
          {title}
        </Text>
        {text ? (
          <Text className="d-text" style={styles.rowText}>
            {text}
          </Text>
        ) : null}
      </Column>
    </Row>
  );
}

/** A detail written under its name: « Budget », « Le mot de l'organisateur ». */
export function PanelDetail({ label, children, divided = false }: WithChildren & { label: string; divided?: boolean }) {
  return (
    <Row>
      <Column
        className="d-border"
        style={{ ...(divided ? { borderTop: `1px solid ${styles.colors.border}` } : {}), padding: '14px 0' }}
      >
        <Text className="d-text" style={{ ...styles.rowText, margin: '0 0 2px' }}>
          {label}
        </Text>
        <Text className="d-title" style={styles.rowTitle}>
          {children}
        </Text>
      </Column>
    </Row>
  );
}

/** An email address as text: a link without the look, so that the clients don't turn it blue. */
export function EmailAddress({ children }: { readonly children: string }) {
  return (
    <Link
      className="d-title"
      href={`mailto:${children}`}
      style={{ color: styles.colors.foreground, fontWeight: 600, textDecoration: 'none' }}
    >
      {children}
    </Link>
  );
}
