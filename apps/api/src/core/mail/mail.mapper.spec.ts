import type { MailPayload } from './mail.type';

import { render } from '@wishlist/mail';
import { unescape as unescapeHtml } from 'lodash';

import { mapPayloadToEmail } from './mail.mapper';
import { MailTemplate } from './mail.type';

const base = { to: 'test@test.fr', subject: 'Test' };

// One payload per template so every react-email component is rendered at least once.
const payloads: MailPayload[] = [
  {
    ...base,
    template: MailTemplate.VERIFY_EMAIL,
    context: { verificationCode: '123456', url: 'https://wishlistapp.fr/verify-email?code=123456' },
  },
  { ...base, template: MailTemplate.WELCOME_USER, context: { mainUrl: 'https://wishlistapp.fr' } },
  {
    ...base,
    template: MailTemplate.RESET_PASSWORD,
    context: { url: 'https://wishlistapp.fr/reset?email=jean%40test.fr&token=abc' },
  },
  {
    ...base,
    template: MailTemplate.SECRET_SANTA_DRAW,
    context: {
      eventTitle: 'Noël',
      eventUrl: 'https://x/e',
      budget: '30 €',
      description: 'X',
      isStandalone: true,
    },
  },
  {
    ...base,
    template: MailTemplate.SECRET_SANTA_DRAW,
    context: { eventTitle: 'Noël', eventUrl: 'https://x/e', isStandalone: false },
  },
  { ...base, template: MailTemplate.SECRET_SANTA_CANCEL, context: { eventTitle: 'Noël', eventUrl: 'https://x/e' } },
  {
    ...base,
    template: MailTemplate.NEW_ITEMS_REMINDER,
    context: {
      updates: [
        {
          ownerName: 'Jean',
          wishlistTitle: 'Liste',
          wishlistUrl: 'https://x/w',
          nbItems: 3,
          eventTitles: ['Noël'],
        },
      ],
    },
  },
  {
    ...base,
    template: MailTemplate.ADDED_TO_EVENT,
    context: { eventTitle: 'Noël', eventUrl: 'https://x/e', invitedBy: 'Marie' },
  },
  {
    ...base,
    template: MailTemplate.ADDED_TO_EVENT_NEW_USER,
    context: { eventTitle: 'Noël', registerUrl: 'https://x/r', invitedBy: 'Marie' },
  },
  {
    ...base,
    template: MailTemplate.ADDED_TO_WISHLIST_AS_CO_OWNER,
    context: { wishlistTitle: 'Liste', wishlistUrl: 'https://x/w', invitedBy: 'Marie' },
  },
  {
    ...base,
    template: MailTemplate.CONFIRM_EMAIL_CHANGE,
    context: { url: 'https://x/c', newEmail: 'new@test.fr' },
  },
  {
    ...base,
    template: MailTemplate.EMAIL_CHANGE_NOTIFICATION,
    context: { newEmail: 'new@test.fr', refuseUrl: 'https://x/refuse' },
  },
  { ...base, template: MailTemplate.EMAIL_CHANGED_CONFIRMATION, context: { newEmail: 'new@test.fr' } },
  { ...base, template: MailTemplate.EMAIL_CHANGED_SUCCESS, context: { email: 'new@test.fr' } },
  {
    ...base,
    template: MailTemplate.BIRTHDAY_REMINDER,
    context: {
      firstName: 'Marie',
      createEventUrl: 'https://wishlistapp.fr/events/new',
      createWishlistUrl: 'https://wishlistapp.fr/wishlists/new',
    },
  },
  {
    ...base,
    template: MailTemplate.WISHLIST_REMINDER,
    context: { eventTitle: 'Noël', remindedBy: 'Marie', daysLeft: 3, url: 'https://x/e', hasAccount: true },
  },
  {
    ...base,
    template: MailTemplate.WISHLIST_REMINDER,
    context: { eventTitle: 'Noël', remindedBy: 'Marie', daysLeft: 0, url: 'https://x/r', hasAccount: false },
  },
  {
    ...base,
    template: MailTemplate.NEWS,
    context: {
      appUrl: 'https://x/app',
      publicListUrl: 'https://x/lists/new',
      secretSantaUrl: 'https://x/secret-santas/new',
      notificationsUrl: 'https://x/notifications',
      termsUrl: 'https://x/terms',
      privacyUrl: 'https://x/privacy',
    },
  },
];

/** Every link given to a template, however deep it is in its context. */
const linksOf = (value: unknown): string[] => {
  if (typeof value === 'string') return value.startsWith('https://') ? [value] : [];
  if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(linksOf);
  return [];
};

/** The links of an email that have a text: many mailboxes hide the images, and the links around them. */
const textLinksOf = (html: string): string[] =>
  [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)]
    .filter(([, , content]) => content?.replace(/<!--.*?-->|<[^>]+>|\s|&\w+;/gs, ''))
    .map(([, link]) => unescapeHtml(link));

describe('mapPayloadToEmail', () => {
  it('maps every MailTemplate value to a payload (exhaustive coverage)', () => {
    const covered = new Set(payloads.map(p => p.template));
    expect(covered).toEqual(new Set(Object.values(MailTemplate)));
  });

  it.each(payloads.map(p => [p.template, p] as const))('renders %s to non-empty html', async (_template, payload) => {
    const html = await render(mapPayloadToEmail(payload));

    expect(html).toContain('<html');
    expect(html).toContain('Wishlist');
  });

  it.each(
    payloads.flatMap(payload => linksOf(payload.context).map(link => [payload.template, link, payload] as const)),
  )('makes %s open %s', async (_template, link, payload) => {
    const html = await render(mapPayloadToEmail(payload));

    expect(textLinksOf(html)).toContain(link);
  });

  describe('foot of the email', () => {
    const [, payload] = payloads as [MailPayload, MailPayload];
    const textOf = (html: string) =>
      unescapeHtml(html.replace(/<!--.*?-->|<[^>]+>/gs, '')).replaceAll(/&nbsp;|\u00a0/g, ' ');

    it('should tell a guest who entered their address, and how to take it back', async () => {
      const removeUrl = 'https://x/stop-emails/invitations/t';
      const privacyUrl = 'https://x/privacy';
      const html = await render(
        mapPayloadToEmail({
          ...payload,
          footer: { audience: 'guest', invitedBy: 'Marie Dupont', eventTitle: 'Noël', removeUrl, privacyUrl },
        }),
      );

      expect(textOf(html)).toContain('Votre adresse a été saisie par Marie Dupont pour « Noël ».');
      expect(textLinksOf(html)).toEqual(expect.arrayContaining([removeUrl, privacyUrl]));
    });

    it('should link a user to their settings, and to the end of the emails that can be turned off', async () => {
      const settingsUrl = 'https://x/settings';
      const unsubscribeUrl = 'https://x/stop-emails/notifications/new_items/t';
      const optional = await render(
        mapPayloadToEmail({ ...payload, footer: { audience: 'user', settingsUrl, unsubscribeUrl } }),
      );
      const mandatory = await render(mapPayloadToEmail({ ...payload, footer: { audience: 'user', settingsUrl } }));

      expect(textLinksOf(optional)).toEqual(expect.arrayContaining([settingsUrl, unsubscribeUrl]));
      expect(textLinksOf(mandatory)).toContain(settingsUrl);
      expect(textOf(mandatory)).not.toContain('Ne plus recevoir');
    });

    it('should leave the emails about the account without any setting', async () => {
      const text = textOf(await render(mapPayloadToEmail(payload)));

      expect(text).toContain('Mail automatique');
      expect(text).not.toMatch(/Ne plus recevoir|Gérer mes notifications/);
    });
  });
});
