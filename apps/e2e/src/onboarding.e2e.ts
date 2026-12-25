import { newPerson } from './support/person';
import { confirmEmail, expect, fillSignUp, test as it } from './support/test';

it.describe('Onboarding', () => {
  it('leads from the landing page to what the new user came for', async ({ page, mailbox }) => {
    const user = newPerson('Nora');

    await page.goto('/');
    await page.getByRole('link', { name: 'Créer ma liste gratuitement' }).first().click();
    await fillSignUp(page, user);
    await confirmEmail(page, mailbox, user);

    await expect(page.getByText('Bienvenue Nora !')).toBeVisible();
    await page.getByRole('button', { name: /^Partager une liste de mariage/ }).click();
    await page.getByRole('radio', { name: 'Amis ou proches' }).click();
    await page.getByRole('button', { name: 'Créer ma liste' }).click();

    await page.getByLabel('Nom de la liste').fill('Notre mariage');
    await page.getByRole('button', { name: 'Créer la liste' }).click();
    await expect(page.getByRole('heading', { name: 'Notre mariage' })).toBeVisible();
    await expect(page.getByText('Votre lien à partager')).toBeVisible();
  });
});
