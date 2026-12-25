import { newPerson } from './support/person';
import { confirmEmail, expect, fillSignUp, test as it } from './support/test';

it.describe('Public list', () => {
  it('lets a visitor offer a gift after signing up, and shows it as taken to the others', async ({
    page,
    api,
    mailbox,
    openOtherPhone,
  }) => {
    const [owner, visitor] = [newPerson('Camille'), newPerson('Hugo')];
    const token = await api.createPublicList(await api.signUp(owner), 'Notre mariage', ['Une cocotte', 'Un vélo']);

    await page.goto(`/lists/${token}`);
    await expect(page.getByRole('heading', { name: 'Notre mariage' })).toBeVisible();
    await page.getByRole('button', { name: "Je l'offre : Un vélo" }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Créer mon compte gratuit' }).click();
    await fillSignUp(page, visitor);
    await confirmEmail(page, mailbox, visitor);

    await expect(page.getByRole('listitem').filter({ hasText: 'Un vélo' })).toContainText("Vous l'offrez");
    await expect(page.getByRole('button', { name: "Je l'offre : Une cocotte" })).toBeVisible();

    const otherPhone = await openOtherPhone();
    await otherPhone.goto(`/lists/${token}`);
    await expect(otherPhone.getByRole('listitem').filter({ hasText: 'Un vélo' })).toContainText('Déjà réservé');
    await expect(otherPhone.getByRole('button', { name: "Je l'offre : Une cocotte" })).toBeVisible();
  });
});
