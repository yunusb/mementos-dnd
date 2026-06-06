import { defineConfig } from '@playwright/test';

export default defineConfig({
	retries: process.env.CI ? 1 : 0,
	webServer: { command: 'npm run build && npm run preview', port: 56001 },
	testMatch: '**/*.e2e.{ts,js}'
});
