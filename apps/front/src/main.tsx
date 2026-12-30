import { TanStackDevtools } from '@tanstack/react-devtools';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools';
import { RouterProvider } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { LDProvider } from 'launchdarkly-react-client-sdk';
import * as ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { Provider as ReduxProvider } from 'react-redux';

import { Notifications } from './components/common/Notifications';
import { startAnalytics } from './core/analytics';
import { createQueryClient } from './core/query-client';
import { store } from './core/store';
import { startUsageTracking } from './core/usage/usage-tracking';
import { environment } from './environment';
import { startPwa } from './pwa/pwa-install';
import { router } from './router';
import { AppThemeProvider } from './theme/ThemeProvider';

/** The router goes to the top of its first page, which someone already reading it has left. */
function keepScroll() {
  const { scrollX, scrollY } = window;
  const unsubscribe = router.subscribe('onRendered', () => {
    unsubscribe();
    window.scrollTo(scrollX, scrollY);
  });
}

async function main() {
  const needRedirect =
    window.location.hostname === 'wishlist-stephan.web.app' ||
    window.location.hostname === 'wishlist-stephan.firebaseapp.com';

  if (needRedirect) {
    // Set referrer policy to no-referrer
    const meta = document.createElement('meta');
    meta.name = 'referrer';
    meta.content = 'no-referrer';
    document.head.appendChild(meta);

    // Use replace() to redirect without adding to browser history and without referrer
    window.location.replace('https://wishlistapp.fr');
    return;
  }

  startPwa();
  if (environment.env === 'production') startAnalytics(router.history);

  const queryClient = createQueryClient();
  // Before `router.load()` below: otherwise the first page is not counted
  startUsageTracking({ router, queryClient, store });

  const container = document.getElementById('root') as HTMLElement;
  if (document.documentElement.classList.contains('opens-app')) {
    // Signed in: the landing page written in the HTML is hidden, and never shown
    container.replaceChildren();
    document.documentElement.classList.remove('opens-app');
  } else if (container.hasChildNodes()) {
    // The build wrote the page in the HTML (see `prerender-pages.ts`): it stays until the app is ready to draw the same
    await router.load();
    keepScroll();
  }

  const root = ReactDOM.createRoot(container);

  if (environment.env === 'development') {
    // Used for the TanStack Query Devtools extension in browser
    // @ts-expect-error - This is a global variable for the TanStack Query client
    window.__TANSTACK_QUERY_CLIENT__ = queryClient;
  }

  // @ts-expect-error - This is a global variable for the Wishlist environment
  window.__WISHLIST_ENVIRONMENT__ = environment;

  root.render(
    <HelmetProvider>
      <LDProvider clientSideID={environment.launchdarklyClientSideiD} reactOptions={{ useCamelCaseFlagKeys: false }}>
        <Notifications />
        <QueryClientProvider client={queryClient}>
          <ReduxProvider store={store}>
            <AppThemeProvider>
              <RouterProvider router={router} context={{ queryClient }} />
              <TanStackDevtools
                config={{ position: 'middle-right' }}
                plugins={[
                  {
                    name: 'TanStack Query',
                    render: <ReactQueryDevtoolsPanel client={queryClient} />,
                    defaultOpen: true,
                  },
                  {
                    name: 'TanStack Router',
                    render: <TanStackRouterDevtoolsPanel router={router} />,
                    defaultOpen: false,
                  },
                ]}
              />
            </AppThemeProvider>
          </ReduxProvider>
        </QueryClientProvider>
      </LDProvider>
    </HelmetProvider>,
  );
}

void main();
