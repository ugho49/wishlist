import type { CaptureResult } from 'posthog-js';

import { createEventCleaner } from './usage-privacy';

const PAGE_MODELS: Record<string, string> = { '/': '/', '/lists/abc': '/lists/$token', '/login': '/login' };
const cleanEvent = createEventCleaner(pathname => PAGE_MODELS[pathname] ?? '/404');
const origin = window.location.origin;

const clean = (properties: Record<string, unknown>) =>
  cleanEvent({ uuid: '1', event: 'test', properties } as CaptureResult).properties;

describe('createEventCleaner', () => {
  it.each([
    [`${origin}/lists/abc`, `${origin}/lists/$token`],
    [`${origin}/login?redirectUrl=%2Flists%2Fabc#abc`, `${origin}/login`],
    // What the SDK makes of `?gclid=1&token=abc`
    [`${origin}/?gclid=<masked>&token=abc`, `${origin}/`],
    [`${origin}/?name=(abc)&token=abc`, `${origin}/`],
    ['https://www.amazon.fr/dp/B0ABC?tag=1', 'https://www.amazon.fr'],
    ['/lists/abc?reserve=1', '/lists/$token'],
  ])('should turn %s into %s', (address, expected) => {
    expect(clean({ $current_url: address })).toEqual({ $current_url: expected });
  });

  it('should clean the addresses and the emails inside a text', () => {
    const message = `Failed to load ${origin}/lists/abc?a=1 for lea.martin@test.fr (${origin}/login:12:4)`;

    expect(clean({ message })).toEqual({
      message: `Failed to load ${origin}/lists/$token for (email) (${origin}/404)`,
    });
  });

  it('should clean what is deep inside, and the names of the properties', () => {
    const heatmap = { [`${origin}/lists/abc`]: [{ x: 12, y: 40, from: '/lists/abc' }] };

    expect(clean({ $heatmap_data: heatmap })).toEqual({
      $heatmap_data: { [`${origin}/lists/$token`]: [{ x: 12, y: 40, from: '/lists/$token' }] },
    });
  });

  it('should drop the title of the page, which is often the name of a list', () => {
    expect(clean({ title: 'Mariage de Léa', $title: 'Mariage de Léa', count: 2 })).toEqual({ count: 2 });
  });

  it('should clean what is kept about the person too', () => {
    const event = cleanEvent({
      uuid: '1',
      event: '$identify',
      properties: {},
      $set: { $current_url: `${origin}/lists/abc` },
      $set_once: { $initial_current_url: `${origin}/lists/abc` },
    } as CaptureResult);

    expect(event.$set).toEqual({ $current_url: `${origin}/lists/$token` });
    expect(event.$set_once).toEqual({ $initial_current_url: `${origin}/lists/$token` });
  });

  it('should leave the counts, the choices and the dates as they are', () => {
    const properties = { count: 3, is_public: true, mode: 'SHARED', at: new Date(0), nothing: null };

    expect(clean(properties)).toEqual(properties);
  });
});
