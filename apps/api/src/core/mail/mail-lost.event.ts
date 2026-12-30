import type { MailTemplate } from './mail.type';

/** An email will never leave: refused at every attempt, or too late for another day. */
export class MailLostEvent {
  public readonly template: MailTemplate;

  constructor(props: { template: MailTemplate }) {
    this.template = props.template;
  }
}
