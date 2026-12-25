import { ThemeProvider } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterLuxon } from '@mui/x-date-pickers/AdapterLuxon';
import { TanStackDevtools } from '@tanstack/react-devtools';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools';
import { RouterProvider } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { LDProvider } from 'launchdarkly-react-client-sdk';
import { type PropsWithChildren, useMemo } from 'react';
import * as ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { Provider as ReduxProvider } from 'react-redux';

import { store } from './core/store';
import { environment } from './environment';
import { startPwa } from './pwa/pwa-install';
import { router } from './router';
import { createMuiTheme } from './theme';
import { AppThemeProvider, useAppTheme } from './theme/ThemeProvider';

const MuiTheme = ({ children }: PropsWithChildren) => {
  const { theme } = useAppTheme();
  const muiTheme = useMemo(() => createMuiTheme(theme), [theme]);

  return <ThemeProvider theme={muiTheme}>{children}</ThemeProvider>;
};

function main() {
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

  const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
      },
      mutations: {
        retry: false,
      },
    },
  });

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
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3_000,
            className: 'rounded-xl! border bg-popover! text-popover-foreground! shadow-lifted!',
          }}
        />
        <QueryClientProvider client={queryClient}>
          <ReduxProvider store={store}>
            <AppThemeProvider>
              <MuiTheme>
                <LocalizationProvider dateAdapter={AdapterLuxon} adapterLocale="fr">
                  <RouterProvider router={router} context={{ queryClient }} />
                  <TanStackDevtools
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
                </LocalizationProvider>
              </MuiTheme>
            </AppThemeProvider>
          </ReduxProvider>
        </QueryClientProvider>
      </LDProvider>
    </HelmetProvider>,
  );
}

main();
