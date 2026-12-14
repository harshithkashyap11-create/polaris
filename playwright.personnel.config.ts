import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/personnel', outputDir: '.impeccable/review/personnel-test-results', fullyParallel: false, workers: 1, timeout: 60_000,
  expect: { timeout: 15_000 }, reporter: [['list'], ['json', { outputFile: '.impeccable/review/personnel-results.json' }]],
  use: { baseURL: process.env.PERSONNEL_TEST_URL ?? 'http://localhost:5174', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: 'npm run dev -- --port 5174 --strictPort', url: 'http://localhost:5174', reuseExistingServer: true, timeout: 60_000 },
});
