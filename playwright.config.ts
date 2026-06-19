import { defineConfig } from '@playwright/test';

const skipWebServer = process.env.PLAYWRIGHT_SKIP_WEB_SERVER === 'true';

export default defineConfig({
	retries: process.env.CI ? 1 : 0,
	...(skipWebServer
		? {}
		: { webServer: { command: 'npm run build && npm run preview', port: 56001 } }),
	testMatch: '**/*.e2e.{ts,js}'
});
