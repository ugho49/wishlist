import type { ErrorComponentProps } from '@tanstack/react-router';

import { PublicPage } from './PublicPage';
import { RouteErrorScreen } from './RouteErrorScreen';

/** `errorComponent` of the routes that use `PublicPage`: they have no navigation around the page. */
export const PublicRouteErrorScreen = (props: ErrorComponentProps) => (
  <PublicPage>
    <RouteErrorScreen {...props} />
  </PublicPage>
);
