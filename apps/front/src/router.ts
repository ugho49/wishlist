import { createRouter } from '@tanstack/react-router';

import { RouteErrorScreen } from './components/common/RouteErrorScreen';
import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  trailingSlash: 'never',
  defaultErrorComponent: RouteErrorScreen,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
