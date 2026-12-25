import { defineConfig, devices } from '@playwright/test';

import { API_URL, FRONT_URL } from './servers';

const isCI = Boolean(process.env['CI']);
const reports = '../../junit_reports/e2e';
const frontBuild = '--mode e2e --outDir ../../dist/apps/front-e2e';

export default defineConfig({
  testDir: './src',
  testMatch: '**/*.e2e.ts',
  outputDir: `${reports}/results`,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `${reports}/html` }],
    ...(isCI ? [['github'] as const] : []),
  ],

  use: {
    // Most people come from a link, on their phone
    ...devices['Pixel 7'],
    baseURL: FRONT_URL,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    contextOptions: { reducedMotion: 'reduce' },
    serviceWorkers: 'block',
    trace: 'on-first-retry',
    // A browser already on the machine, instead of the one of `playwright install`
    launchOptions: { executablePath: process.env['CHROMIUM_PATH'] },
  },

  webServer: [
    {
      name: 'api',
      command: 'bun run --preload @znight/compiler/bun src/main.ts',
      cwd: '../api',
      url: `${API_URL}/health`,
    },
    {
      name: 'front',
      command: `vite build ${frontBuild} --logLevel warn && vite preview ${frontBuild} --port ${new URL(FRONT_URL).port} --strictPort`,
      cwd: '../front',
      url: FRONT_URL,
    },
  ],
});
