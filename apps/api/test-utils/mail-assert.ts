import type { AxiosInstance } from 'axios';

import { unescape as unescapeHtml } from 'lodash';

import { expect } from 'bun:test';

type MailAssertion = () => Promise<unknown>;

type MailContact = { address: string };

type MaildevEmailDto = {
  subject: string;
  from: MailContact[];
  to: MailContact[];
  html: string;
};

type GetMailResult = {
  mail: MaildevEmailDto | undefined;
  index: number | string;
};

type AssertMail = {
  subject: string;
  from: string | string[];
  to: string | string[];
};

export class MailsAssert {
  private readonly assertions = new Set<MailAssertion>();

  private mailsCached: MaildevEmailDto[] = [];
  private dataFetched = false;

  constructor(
    private readonly http: AxiosInstance,
    /** Waits until no email is on its way any more. */
    private readonly settle: () => Promise<void>,
  ) {}

  hasReceiveInAnyOrder(expected: AssertMail[]): this {
    this.assertions.add(async () => {
      const mails = await this.getMails();

      for (const expectedMail of expected) {
        const expectedTo = Array.isArray(expectedMail.to) ? expectedMail.to : [expectedMail.to];
        const expectedFrom = Array.isArray(expectedMail.from) ? expectedMail.from : [expectedMail.from];

        const mail = mails.find(
          candidate =>
            expectedTo.every(to => candidate.to.some(t => t.address === to)) &&
            expectedFrom.every(from => candidate.from.some(f => f.address === from)) &&
            candidate.subject === expectedMail.subject,
        );

        expect(
          mail,
          `Mail with receiver(s) "${expectedTo.join(', ')}" and sender "${expectedFrom.join(', ')}" and subject "${expectedMail.subject}" not found`,
        ).toBeDefined();
      }
    });

    return this;
  }

  hasNumberOfEmails(expected: number): this {
    this.assertions.add(async () => {
      const mails = await this.getMails();

      expect(mails.length, 'Wrong number of length for mails').toEqual(expected);
    });

    return this;
  }

  hasReceivers(expected: string[]): this {
    this.assertions.add(async () => {
      const mails = await this.getMails();

      expect(
        mails.flatMap(mail => mail.to.map(to => to.address)),
        'Wrong receivers for mails',
      ).toIncludeAllMembers(expected);
    });

    return this;
  }

  hasSubject(subject: string): this {
    this.assertions.add(async () => {
      const mails = await this.getMails();

      for (const mail of mails) {
        expect(mail.subject, `Wrong subject for mail to ${mail.to.map(to => to.address).join(', ')}`).toEqual(subject);
      }
    });

    return this;
  }

  mail(index = 0): MailAssert {
    return new MailAssert(
      this,
      () =>
        this.getMails()
          .then(mails => mails[index])
          .then(mail => ({ mail, index })),
      assertion => this.assertions.add(assertion),
    );
  }

  /** The first email received by this address, when the order of the emails is not known. */
  mailTo(address: string): MailAssert {
    return new MailAssert(
      this,
      () =>
        this.getMails()
          .then(mails => mails.find(candidate => candidate.to.some(to => to.address === address)))
          .then(mail => ({ mail, index: address })),
      assertion => this.assertions.add(assertion),
    );
  }

  /**
   * If you await your assertions, you don't need to call this method.
   *
   * @example
   *
   * ```ts
   * await expectMails().hasSubject('Test').check()
   *
   * // Same as:
   * await expectMails().hasSubject('Test')
   * ```
   */
  async check() {
    for (const assertion of this.assertions) {
      await assertion();
    }
  }

  // Thenable pattern: allow to chain assertions with await without a check() call
  // biome-ignore lint/suspicious/noThenProperty: Thenable pattern expected here
  then(onFulfilled: () => unknown, onRejected?: (error: unknown) => unknown): Promise<unknown> {
    return this.check().then(onFulfilled, onRejected);
  }

  private async getMails(): Promise<MaildevEmailDto[]> {
    if (this.dataFetched) {
      return this.mailsCached;
    }

    await this.settle();
    const { data } = await this.http.get<MaildevEmailDto[]>('/api/email');

    this.mailsCached = data;
    this.dataFetched = true;

    return data;
  }
}

class MailAssert {
  constructor(
    private readonly parent: MailsAssert,
    private readonly getMail: () => Promise<GetMailResult>,
    private readonly addAssertion: (assertion: MailAssertion) => void,
  ) {}

  hasSubject(subject: string): this {
    this.addAssertion(async () => {
      const { mail, index } = await this.getMail();
      expect(mail?.subject, `Wrong value for subject of mail[${index}]`).toEqual(subject);
    });

    return this;
  }

  hasReceiver(mailAddress: string[] | string): this {
    const receiverEmails = Array.isArray(mailAddress) ? mailAddress : [mailAddress];

    this.addAssertion(async () => {
      const { mail, index } = await this.getMail();
      expect(
        mail?.to?.map(value => value.address),
        `Wrong value for receiver of mail[${index}]`,
      ).toEqual(receiverEmails);
    });

    return this;
  }

  hasSender(mailAddress: string[] | string): this {
    const senderEmails = Array.isArray(mailAddress) ? mailAddress : [mailAddress];

    this.addAssertion(async () => {
      const { mail, index } = await this.getMail();
      expect(
        mail?.from?.map(value => value.address),
        `Wrong value for sender of mail[${index}]`,
      ).toEqual(senderEmails);
    });

    return this;
  }

  /** Checks that the email has a link (or a button) to this address. */
  hasLink(expected: RegExp): this {
    this.addAssertion(async () => {
      const { mail, index } = await this.getMail();
      const links = [...(mail?.html ?? '').matchAll(/href="([^"]+)"/g)].map(([, link]) => unescapeHtml(link));

      expect(links, `Missing link in mail[${index}]`).toContainEqual(expect.stringMatching(expected));
    });

    return this;
  }

  mail(index = 0): MailAssert {
    return this.parent.mail(index);
  }

  mailTo(address: string): MailAssert {
    return this.parent.mailTo(address);
  }

  /**
   * If you await your assertions, you don't need to call this method.
   *
   * @example
   * ```ts
   * await expectMails().hasNumberOfEmails(1).mail(0).hasSubject('Test').check()
   *
   * // Same as:
   * await expectMails().hasNumberOfEmails(1).mail(0).hasSubject('Test')
   * ```
   */
  check() {
    return this.parent.check();
  }

  // Thenable pattern: allow to chain assertions with await without a check() call
  // biome-ignore lint/suspicious/noThenProperty: Thenable pattern expected here
  then(onFulfilled: () => unknown, onRejected?: (error: unknown) => unknown): Promise<unknown> {
    return this.check().then(onFulfilled, onRejected);
  }
}
