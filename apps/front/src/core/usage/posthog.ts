import type { BeforeSendFn } from 'posthog-js';

import { AnalyticsExtensions, ErrorTrackingExtensions } from 'posthog-js/dist/extension-bundles';
import posthog from 'posthog-js/dist/module.slim.no-external';
// Adds itself to the page, where the SDK looks for it: otherwise it would load it from PostHog, which the CSP refuses
import 'posthog-js/dist/web-vitals';

export type UsagePerson = { id: string; isAdmin: boolean };

type PosthogOptions = {
  token: string;
  host: string;
  person: UsagePerson | undefined;
  beforeSend: BeforeSendFn;
};

/** Heavy: only imported once the page is loaded, by `usage-tracking.ts`. */
export function openPosthog({ token, host, person, beforeSend }: PosthogOptions) {
  posthog.init(token, {
    api_host: host,
    ui_host: 'https://eu.posthog.com',
    defaults: '2026-08-30',
    extensionClasses: { ...AnalyticsExtensions, ...ErrorTrackingExtensions },
    persistence: 'memory',
    bootstrap: person ? { distinctID: person.id, isIdentifiedID: true } : {},
    before_send: beforeSend,
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: true,
    capture_heatmaps: true,
    capture_performance: { web_vitals: true, web_vitals_attribution: false, network_timing: false },
    capture_exceptions: true,
    capture_dead_clicks: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    disableDeviceModel: true,
    mask_personal_data_properties: true,
  });
  return posthog;
}
