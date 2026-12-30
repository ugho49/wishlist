import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';

import { SEO } from './SEO';

const contents = (selector: string, attribute: string) =>
  [...document.head.querySelectorAll(selector)].map(tag => tag.getAttribute(attribute));

describe('SEO', () => {
  it('should replace the tags written by the build, and those of the root route', async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    document.head.innerHTML = `
      <title data-build-head>Accueil</title>
      <link data-build-head rel="canonical" href="https://wishlistapp.fr/" />
      <meta data-build-head name="description" content="La page d'accueil" />
      <meta name="viewport" content="width=device-width" />`;
    const root = createRoot(document.createElement('div'));

    await act(async () =>
      root.render(
        <HelmetProvider>
          <SEO />
          <SEO page="/liste-de-mariage" />
        </HelmetProvider>,
      ),
    );

    expect(document.querySelectorAll('title')).toHaveLength(1);
    expect(document.title).toContain('Liste de mariage');
    expect(contents('link[rel="canonical"]', 'href')).toEqual(['https://wishlistapp.fr/liste-de-mariage']);
    expect(contents('meta[name="robots"]', 'content')).toEqual(['index, follow']);
    expect(contents('meta[name="description"]', 'content')).toHaveLength(1);
    expect(contents('meta[name="viewport"]', 'content')).toHaveLength(1);

    await act(async () => root.unmount());
  });
});
