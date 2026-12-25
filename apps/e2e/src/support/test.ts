import type { BrowserContext, Page } from '@playwright/test';
import type { Person } from './person';

import { test as base, expect } from '@playwright/test';

import { Api } from './api';
import { Mailbox } from './mailbox';

type Fixtures = {
  api: Api;
  mailbox: Mailbox;
  /** Opens the app on the phone of somebody else, who has never been there. */
  openOtherPhone: () => Promise<Page>;
};

/** `page` is a phone that has never opened the app. */
export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => use(new Api(request)),
  mailbox: async ({ request }, use) => use(new Mailbox(request)),

  context: async ({ context }, use) => {
    await stayLocal(context);
    await use(context);
  },

  openOtherPhone: async ({ browser }, use) => {
    const phones: BrowserContext[] = [];
    await use(async () => {
      const phone = await browser.newContext();
      phones.push(phone);
      await stayLocal(phone);
      return phone.newPage();
    });
    await Promise.all(phones.map(phone => phone.close()));
  },
});

export { expect };

/** Fonts, feature flags, Google: a test never depends on what is not started with it. */
async function stayLocal(context: BrowserContext): Promise<void> {
  await context.route(
    url => url.hostname !== 'localhost',
    route => route.abort(),
  );
}

/** From the sign-up page. */
export async function fillSignUp(page: Page, person: Person): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Créer un compte' })).toBeVisible();
  await page.getByLabel('Prénom').fill(person.firstName);
  await page.getByLabel('Nom', { exact: true }).fill(person.lastName);
  await page.getByLabel('Email').fill(person.email);
  await page.getByLabel('Mot de passe').fill(person.password);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
}

/** From the page that asks for the code received by email. */
export async function confirmEmail(page: Page, mailbox: Mailbox, person: Person): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Confirmez votre adresse' })).toBeVisible();
  await page.getByLabel('Code reçu par email').fill(await mailbox.verificationCode(person.email));
  await page.getByRole('button', { name: 'Confirmer' }).click();
}
