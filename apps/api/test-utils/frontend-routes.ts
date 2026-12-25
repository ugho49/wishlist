import type { CoreConfig } from '../src/core/core.config';

import { FrontendRoutesService } from '../src/core/frontend-routes/frontend-routes.service';

/** The real links of the frontend, under `https://app.test`. */
export const createFrontendRoutes = () =>
  new FrontendRoutesService({ frontendBaseUrl: 'https://app.test' } as CoreConfig);
