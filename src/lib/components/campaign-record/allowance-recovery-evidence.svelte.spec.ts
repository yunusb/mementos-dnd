import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime.js';

import '../../../routes/layout.css';
import AllowanceRecoveryEvidence from './__fixtures__/allowance-recovery-evidence.svelte';

describe('US024-T005 allowance recovery rendered fixtures', () => {
	afterEach(() => {
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
	});

	it.each([
		['waiting', 'light', 'Waiting for processing'],
		['renewed', 'dark', 'Ready to continue processing'],
		['reserving', 'light', 'Checking processing capacity'],
		['deployment_pause', 'dark', 'Processing temporarily paused'],
		['reconciliation', 'light', 'Processing outcome being checked']
	] as const)('renders the %s state in %s mode', async (scenario, theme, heading) => {
		document.documentElement.classList.toggle('dark', theme === 'dark');
		document.documentElement.dataset.theme = theme;
		const screen = await render(AllowanceRecoveryEvidence, { scenario, theme });

		await expect.element(screen.getByText(heading)).toBeVisible();
		expect(document.querySelectorAll('ol[aria-label="Processing steps"] > li')).toHaveLength(5);
		const main = document.querySelector('main');
		expect(main?.classList.contains('dark')).toBe(theme === 'dark');
		expect(getComputedStyle(main as HTMLElement).backgroundColor).toBe(
			theme === 'dark' ? 'rgb(20, 24, 20)' : 'rgb(241, 243, 239)'
		);
		expect(document.body.textContent ?? '').not.toMatch(/provider|queue|€|EUR/i);
	});

	it.runIf(import.meta.env.VITE_US024_T005_WRITE_EVIDENCE === 'true')(
		'captures the English light desktop waiting fixture',
		async () => {
			document.documentElement.classList.remove('dark');
			document.documentElement.dataset.theme = 'light';
			await page.viewport(1280, 800);
			const screen = await render(AllowanceRecoveryEvidence, {
				scenario: 'waiting',
				theme: 'light'
			});
			await expect.element(screen.getByText('Waiting for processing')).toBeVisible();
			await page.screenshot({
				path: '../../../../docs/work/M002-US-024/evidence/US024-T005-desktop-en-light-waiting.png'
			});
		}
	);

	it.runIf(import.meta.env.VITE_US024_T005_WRITE_EVIDENCE === 'true')(
		'captures the French dark mobile renewed fixture',
		async () => {
			const previousLocale = getLocale();
			overwriteGetLocale(() => 'fr');
			document.documentElement.classList.add('dark');
			document.documentElement.dataset.theme = 'dark';
			try {
				await page.viewport(390, 844);
				const screen = await render(AllowanceRecoveryEvidence, {
					scenario: 'renewed',
					theme: 'dark'
				});
				await expect.element(screen.getByText('Prêt à reprendre le traitement')).toBeVisible();
				await page.screenshot({
					path: '../../../../docs/work/M002-US-024/evidence/US024-T005-mobile-fr-dark-renewed.png'
				});
			} finally {
				overwriteGetLocale(() => previousLocale);
			}
		}
	);
});
