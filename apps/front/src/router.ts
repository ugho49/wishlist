import { createRouter } from '@tanstack/react-router';

import { RouteErrorScreen } from './components/common/RouteErrorScreen';
import { routeTree } from './routeTree.gen';

export const router = createRouter({
  routeTree,
  trailingSlash: 'never',
  defaultErrorComponent: RouteErrorScreen,
  // The code of a screen starts loading as the finger or the pointer reaches its link
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
