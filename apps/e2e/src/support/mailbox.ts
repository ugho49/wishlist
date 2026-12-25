import type { APIRequestContext } from '@playwright/test';

import { expect } from '@playwright/test';

import { FRONT_URL } from '../../servers';

type Mail = { subject: string; to: { address: string }[]; html: string };

/** Reads the emails that the API really sent, as their recipient would. */
export class Mailbox {
  constructor(private readonly request: APIRequestContext) {}

  /** The 6 digits that confirm the address of a new account. */
  async verificationCode(address: string): Promise<string> {
    const { searchParams } = await this.link(address, '/verify-email');
    return searchParams.get('code') ?? '';
  }

  /** The link of an email to a page of the app. Waits for the email: it leaves once the API has answered. */
  async link(address: string, path: string): Promise<URL> {
    let link: string | undefined;
    await expect(async () => {
      const mails = await this.mailsTo(address);
      link = mails
        .flatMap(mail =>
          [...mail.html.matchAll(/href="([^"]+)"/g)].map(([, href = '']) => href.replaceAll('&amp;', '&')),
        )
        .find(href => href.startsWith(`${FRONT_URL}${path}`));
      expect(link, `No link to ${path} in the emails of ${address}`).toBeDefined();
    }).toPass({ timeout: 10_000, intervals: [100, 250, 500] });

    return new URL(link ?? '');
  }

  private async mailsTo(address: string): Promise<Mail[]> {
    const response = await this.request.get(`http://localhost:${process.env['DOCKER_MAIL_PORT_1080']}/api/email`);
    const mails = (await response.json()) as Mail[];
    return mails.filter(mail => mail.to.some(to => to.address === address));
  }
}
