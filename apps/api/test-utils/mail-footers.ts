import { AuthConfig } from '../src/auth/infrastructure/auth.config';
import { LinkSigner } from '../src/auth/infrastructure/link-signer';
import { MailFooters } from '../src/notification/application/mail-footers';
import { createFrontendRoutes } from './frontend-routes';

/** Signs with a fixed secret, so that a spec can make the token that it expects. */
export const createLinkSigner = () =>
  new LinkSigner(Object.assign(new AuthConfig(), { accessTokenSecret: 'test-secret' }));

/** The real footers, whose links go to `https://app.test`. */
export const createMailFooters = () => new MailFooters(createLinkSigner(), createFrontendRoutes());
