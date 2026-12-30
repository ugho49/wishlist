import { newPerson } from './support/person';
import { confirmEmail, expect, fillSignUp, test as it } from './support/test';

it.describe('Secret Santa', () => {
  it('is filled without an account, created by the sign-up, then drawn for guests without an account', async ({
    page,
    mailbox,
    openOtherPhone,
  }) => {
    const [organizer, alice, bob] = [newPerson('Camille'), newPerson('Alice'), newPerson('Bob')];

    await page.goto('/secret-santas/new');
    await page.getByLabel('Nom', { exact: true }).fill('Noël des cousins');
    await page.getByLabel('Prénom de la personne 1').fill(alice.firstName);
    await page.getByLabel('Email de la personne 1').fill(alice.email);
    await page.getByLabel('Prénom de la personne 2').fill(bob.firstName);
    await page.getByLabel('Email de la personne 2').fill(bob.email);
    await page.getByRole('button', { name: 'Continuer' }).click();
    await fillSignUp(page, organizer);

    await expect(page.getByRole('heading', { name: 'Noël des cousins' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Participants 3' })).toBeVisible();

    // The draw writes to the guests: the organizer shows first that they can be written to
    await page.getByRole('link', { name: 'Confirmer mon adresse' }).click();
    await confirmEmail(page, mailbox, organizer);
    await expect(page.getByRole('heading', { name: 'Noël des cousins' })).toBeVisible();

    await page.getByRole('button', { name: 'Lancer le tirage' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Lancer le tirage' }).click();
    await expect(page.getByRole('heading', { name: 'Le tirage est fait' })).toBeVisible();

    const drawnNames: string[] = [];
    for (const guest of [alice, bob]) {
      const phone = await openOtherPhone();
      const link = await mailbox.link(guest.email, '/secret-santas/draw/');
      await phone.goto(link.href);
      await phone.getByRole('button', { name: 'Ouvrir la boule et découvrir à qui vous offrez' }).click();
      await phone.getByRole('button', { name: "C'est noté !" }).click();

      await expect(phone.getByText(`${guest.firstName}, vous offrez un cadeau à`)).toBeVisible();
      const drawnName = await phone.getByRole('heading', { level: 1 }).innerText();
      expect(drawnName).not.toContain(guest.firstName);
      drawnNames.push(drawnName);
    }
    expect(new Set(drawnNames).size).toBe(2);
  });

  it('is joined from its link by someone who signs up on the way', async ({ page, api }) => {
    const [organizer, guest] = [newPerson('Camille'), newPerson('Zoé')];
    const token = await api.createSecretSanta(await api.signUp(organizer), 'Noël du bureau');

    await page.goto(`/secret-santas/join/${token}`);
    await expect(page.getByText('Camille vous invite au Secret Santa')).toBeVisible();
    await page.getByRole('button', { name: 'Je participe' }).click();
    await fillSignUp(page, guest);

    await expect(page.getByRole('heading', { name: 'Noël du bureau' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Participants 2' })).toBeVisible();
    await expect(page.getByRole('heading', { name: "Le tirage n'est pas encore fait" })).toBeVisible();
  });
});
