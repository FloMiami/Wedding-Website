import { defineConfig, devices } from '@playwright/test';

const origin = 'http://127.0.0.1:4173';
const basePath = '/Wedding-Website/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 2,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: origin + basePath,
    launchOptions: { executablePath },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npm run build && node scripts/serve.mjs --port 4173 --base ${basePath}`,
    url: origin + basePath,
    timeout: 30_000,
  },
});
