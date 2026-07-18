import { defineConfig } from '@playwright/test';

const skipStack =
	process.env.PLAYWRIGHT_SKIP_WEB_SERVER === 'true' || process.env.PLAYWRIGHT_SKIP_STACK === 'true';
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
const configuredWorkers = Number.parseInt(process.env.PLAYWRIGHT_WORKERS ?? '1', 10);
const workers =
	Number.isInteger(configuredWorkers) && configuredWorkers > 0 ? configuredWorkers : 1;

export default defineConfig({
	testDir: './e2e/tests',
	retries: process.env.CI ? 1 : 0,
	workers,
	use: { baseURL },
	...(skipStack
		? {}
		: {
				globalSetup: './e2e/global-setup.mjs',
				globalTeardown: './e2e/global-teardown.mjs'
			}),
	testMatch: '**/*.spec.{ts,js}'
});
