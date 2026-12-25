import type { ReactNode } from 'react';

import { createContext, useContext } from 'react';
import { Text } from 'react-email';

import * as styles from '../styles';
import { TextLink } from './ui';

/** What the foot of an email says to its recipient: where its settings are, or where their address comes from. */
export type EmailFooterContent =
  | {
      readonly audience: 'user';
      readonly settingsUrl: string;
      /** Only for the notifications that can be turned off. */
      readonly unsubscribeUrl?: string;
    }
  | {
      readonly audience: 'guest';
      /** Who entered the address of someone without an account. */
      readonly invitedBy: string;
      readonly eventTitle: string;
      readonly removeUrl: string;
      readonly privacyUrl: string;
    };

const EmailFooterContext = createContext<EmailFooterContent | undefined>(undefined);

/** Around a template: it depends on the recipient, that the templates know nothing about. */
export function EmailFooterProvider(props: { readonly content?: EmailFooterContent; readonly children: ReactNode }) {
  return <EmailFooterContext value={props.content}>{props.children}</EmailFooterContext>;
}

export function EmailFooter() {
  const content = useContext(EmailFooterContext);

  return (
    <>
      {content?.audience === 'guest' ? (
        <Text className="d-text" style={styles.footer}>
          Votre adresse a été saisie par {content.invitedBy} pour «&nbsp;{content.eventTitle}&nbsp;». Wishlist ne s'en
          sert que pour cette invitation.
          <br />
          <TextLink href={content.removeUrl}>Ne plus recevoir ces mails</TextLink>
          {' · '}
          <TextLink href={content.privacyUrl}>Confidentialité</TextLink>
        </Text>
      ) : null}
      <Text className="d-text" style={styles.footer}>
        Wishlist, partagez vos souhaits avec simplicité.
        <br />
        Mail automatique, merci de ne pas y répondre.
        {content?.audience === 'user' ? (
          <>
            <br />
            {content.unsubscribeUrl ? (
              <>
                <TextLink href={content.unsubscribeUrl}>Ne plus recevoir ce mail</TextLink>
                {' · '}
              </>
            ) : null}
            <TextLink href={content.settingsUrl}>Gérer mes notifications</TextLink>
          </>
        ) : null}
      </Text>
    </>
  );
}
