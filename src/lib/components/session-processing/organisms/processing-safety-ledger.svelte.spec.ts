import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime.js';

import '../../../../routes/layout.css';
import ProcessingSafetyBoundaryState from '../molecules/processing-safety-boundary-state.svelte';
import ProcessingSafetyEvidence from '../__fixtures__/processing-safety-evidence.svelte';
import {
	operatorAccessFixture,
	processingSafetyFixture
} from '../__fixtures__/processing-safety-fixtures';
import ProcessingSafetyLedger from './processing-safety-ledger.svelte';

describe.sequential('ProcessingSafetyLedger', () => {
	afterEach(() => {
		document.documentElement.classList.remove('dark');
		document.documentElement.removeAttribute('data-theme');
	});

	it.each([
		['healthy', 'Within ceiling'],
		['near_ceiling', 'Near ceiling'],
		['hard_ceiling', 'Processing blocked']
	] as const)('renders the %s deployment state as labelled ledger facts', async (state, label) => {
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture(state),
			access: operatorAccessFixture(),
			authorizeOverride: vi.fn(),
			changeCeiling: vi.fn(),
			changeAccess: vi.fn()
		});

		await expect.element(screen.getByText(label)).toBeVisible();
		await expect.element(screen.getByText('Headroom')).toBeVisible();
		expect(document.querySelectorAll('dl dt')).not.toHaveLength(0);
		expect(document.body.textContent ?? '').not.toMatch(
			/campaign-|session-|private-audio|transcript/i
		);
	});

	it('renders healthy empty usage and access ledgers without inventing operational facts', async () => {
		const safety = processingSafetyFixture('healthy');
		safety.pendingOverrides = [];
		safety.entries = [];
		safety.audit = [];
		const access = operatorAccessFixture();
		access.grants = [];
		access.audit = [];
		const screen = await render(ProcessingSafetyLedger, {
			safety,
			access,
			authorizeOverride: vi.fn(),
			changeCeiling: vi.fn(),
			changeAccess: vi.fn()
		});

		await expect.element(screen.getByText('No usage or reservations recorded.')).toBeVisible();
		await screen.getByRole('tab', { name: 'Operator access' }).click();
		await expect.element(screen.getByText('No operator authority recorded.')).toBeVisible();
	});

	it('requires a reason, returns focus on cancel, and records one selected attempt', async () => {
		const authorizeOverride = vi.fn(async () => ({
			ok: true as const,
			outcome: 'authorized' as const
		}));
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture(),
			access: operatorAccessFixture(),
			authorizeOverride,
			changeCeiling: vi.fn(),
			changeAccess: vi.fn()
		});
		const review = screen.getByRole('button', { name: 'Review', exact: true });

		await review.click();
		await expect
			.element(screen.getByRole('alertdialog', { name: 'Authorize one attempt?' }))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Cancel' }).click();
		await expect.element(review).toHaveFocus();

		await review.click();
		await screen.getByRole('button', { name: 'Confirm one-attempt override' }).click();
		await expect.element(screen.getByText('A reason is required.')).toBeVisible();
		await screen.getByLabelText('Reason').fill('Validated incident recovery.');
		await screen.getByRole('button', { name: 'Confirm one-attempt override' }).click();

		expect(authorizeOverride).toHaveBeenCalledWith({
			currency: 'EUR',
			attemptReference: 'att_Q4sH9dK2mN7xV5bC',
			reason: 'Validated incident recovery.'
		});
		await expect
			.element(screen.getByText('The one-attempt authorization is recorded for this attempt.'))
			.toBeVisible();
	});

	it('keeps a hard-ceiling denial separate from its audited policy action', async () => {
		const authorizeOverride = vi.fn(async () => ({
			ok: false as const,
			reason: 'deployment_ceiling_reached' as const
		}));
		const changeCeiling = vi.fn(async () => ({
			ok: true as const,
			outcome: 'changed' as const,
			revision: 4
		}));
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture('hard_ceiling'),
			access: operatorAccessFixture(),
			authorizeOverride,
			changeCeiling,
			changeAccess: vi.fn()
		});

		await screen.getByRole('button', { name: 'Review', exact: true }).click();
		await screen.getByLabelText('Reason').fill('Must remain within deployment safety.');
		await screen.getByRole('button', { name: 'Confirm one-attempt override' }).click();
		const denialStatus = screen.getByText(/deployment ceiling still blocks/i);
		await expect.element(denialStatus).toBeVisible();
		await expect.element(denialStatus).toHaveFocus();
		await expect
			.element(screen.getByRole('alertdialog', { name: 'Authorize one attempt?' }))
			.not.toBeInTheDocument();
		expect(changeCeiling).not.toHaveBeenCalled();

		await screen.getByRole('button', { name: 'Change ceiling' }).click();
		await expect
			.element(screen.getByRole('alertdialog', { name: 'Change the ceiling separately?' }))
			.toBeVisible();
		await screen.getByLabelText('New ceiling in monetary minor units').fill('7500');
		await screen.getByLabelText('Reason for change').fill('Approved deployment change.');
		await screen.getByRole('button', { name: 'Confirm new ceiling' }).click();
		expect(changeCeiling).toHaveBeenCalledWith({
			currency: 'EUR',
			expectedRevision: 3,
			deploymentCostLimitMinorUnits: 7_500,
			reason: 'Approved deployment change.'
		});
	});

	it('converts a transport failure into a content-safe action result', async () => {
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture(),
			access: operatorAccessFixture(),
			authorizeOverride: vi.fn(async () => {
				throw new Error('Synthetic transport detail that must not render.');
			}),
			changeCeiling: vi.fn(),
			changeAccess: vi.fn()
		});

		await screen.getByRole('button', { name: 'Review', exact: true }).click();
		await screen.getByLabelText('Reason').fill('Validated recovery.');
		await screen.getByRole('button', { name: 'Confirm one-attempt override' }).click();
		await expect
			.element(
				screen.getByText(
					'The authorization was not recorded. Reload operational facts before trying again.'
				)
			)
			.toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('Synthetic transport detail');
	});

	it('confirms restoration of a previously recorded operator grant', async () => {
		const changeAccess = vi.fn(async () => ({
			ok: true as const,
			outcome: 'granted' as const
		}));
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture(),
			access: operatorAccessFixture(),
			authorizeOverride: vi.fn(),
			changeCeiling: vi.fn(),
			changeAccess
		});

		await screen.getByRole('tab', { name: 'Operator access' }).click();
		await screen.getByRole('button', { name: 'Regrant' }).click();
		await expect
			.element(screen.getByRole('alertdialog', { name: 'Restore operator authority?' }))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Restore authority' }).click();
		expect(changeAccess).toHaveBeenCalledWith({
			personReference: 'usr_M4bT7xL2nP9qV5sD',
			action: 'grant'
		});
	});

	it('confirms self-revocation and immediately removes loaded operational facts', async () => {
		const changeAccess = vi.fn(async () => ({
			ok: true as const,
			outcome: 'revoked' as const
		}));
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture(),
			access: operatorAccessFixture(),
			authorizeOverride: vi.fn(),
			changeCeiling: vi.fn(),
			changeAccess
		});

		await screen.getByRole('tab', { name: 'Operator access' }).click();
		await screen.getByRole('button', { name: 'Revoke' }).first().click();
		await expect
			.element(screen.getByRole('alertdialog', { name: 'Revoke operator authority?' }))
			.toBeVisible();
		await expect
			.element(screen.getByText(/loaded operational facts will be removed/i))
			.toBeVisible();
		await screen.getByRole('button', { name: 'Revoke authority' }).click();

		expect(changeAccess).toHaveBeenCalledWith({
			personReference: 'usr_Z6wQ3nR8pK2mV7sT',
			action: 'revoke'
		});
		await expect.element(screen.getByText('Operator authority ended')).toBeVisible();
		expect(document.body.textContent ?? '').not.toContain('usr_B7nKM3paW91QvT2c');
		expect(document.body.textContent ?? '').not.toContain('€39.00');
	});

	it('localizes mobile labels and preserves structured relationships without horizontal overflow', async () => {
		const previousLocale = getLocale();
		overwriteGetLocale(() => 'fr');
		try {
			await page.viewport(390, 844);
			const screen = await render(ProcessingSafetyLedger, {
				safety: processingSafetyFixture(),
				access: operatorAccessFixture(),
				authorizeOverride: vi.fn(),
				changeCeiling: vi.fn(),
				changeAccess: vi.fn()
			});

			await expect.element(screen.getByText('Proche du plafond')).toBeVisible();
			await expect
				.element(screen.getByRole('tab', { name: 'Usage et réservations' }))
				.toBeVisible();
			expect(document.querySelectorAll('dl dt').length).toBeGreaterThan(6);
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
			expect(document.body.textContent ?? '').toContain('usr_B7nKM3paW91QvT2c');
		} finally {
			overwriteGetLocale(() => previousLocale);
		}
	});

	it('keeps dark mobile actions and inactive ledger tabs legible', async () => {
		document.documentElement.classList.add('dark');
		document.documentElement.dataset.theme = 'dark';
		await page.viewport(390, 844);
		const screen = await render(ProcessingSafetyLedger, {
			safety: processingSafetyFixture('healthy'),
			access: operatorAccessFixture(),
			authorizeOverride: vi.fn(),
			changeCeiling: vi.fn(),
			changeAccess: vi.fn()
		});

		expect(
			getComputedStyle(screen.getByRole('button', { name: 'Change ceiling' }).element()).color
		).toBe('rgb(242, 240, 232)');
		expect(
			getComputedStyle(screen.getByRole('tab', { name: 'Operator access' }).element()).color
		).toBe('rgb(184, 189, 181)');
	});

	it('conceals all operational facts in localized denied and dependency states', async () => {
		const previousLocale = getLocale();
		overwriteGetLocale(() => 'fr');
		try {
			const denied = await render(ProcessingSafetyBoundaryState, { kind: 'denied' });
			await expect
				.element(denied.getByRole('heading', { name: 'Autorité d’opérateur requise' }))
				.toBeVisible();
			expect(document.body.textContent ?? '').not.toMatch(/usr_|job_|att_|\bEUR\b|plafond.*\d/i);
			denied.unmount();

			const unavailable = await render(ProcessingSafetyBoundaryState, { kind: 'unavailable' });
			await expect
				.element(unavailable.getByRole('heading', { name: 'Sécurité du traitement indisponible' }))
				.toBeVisible();
			expect(document.body.textContent ?? '').not.toMatch(/database|provider|stack|trace/i);
		} finally {
			overwriteGetLocale(() => previousLocale);
		}
	});

	it.runIf(import.meta.env.VITE_US025_T004_WRITE_EVIDENCE === 'true')(
		'captures the English light desktop operational ledger',
		async () => {
			document.documentElement.classList.remove('dark');
			document.documentElement.dataset.theme = 'light';
			await page.viewport(1280, 900);
			const screen = await render(ProcessingSafetyEvidence, {
				scenario: 'near_ceiling',
				theme: 'light'
			});
			await expect.element(screen.getByText('Near ceiling')).toBeVisible();
			await page.screenshot({
				element: screen.getByRole('main'),
				path: '../../../../../docs/work/M002-US-025/evidence/US025-T004-desktop-en-light-ledger.png'
			});
		}
	);

	it.runIf(import.meta.env.VITE_US025_T004_WRITE_EVIDENCE === 'true')(
		'captures the French dark mobile override confirmation',
		async () => {
			const previousLocale = getLocale();
			overwriteGetLocale(() => 'fr');
			document.documentElement.classList.add('dark');
			document.documentElement.dataset.theme = 'dark';
			try {
				await page.viewport(390, 844);
				const screen = await render(ProcessingSafetyEvidence, {
					scenario: 'near_ceiling',
					theme: 'dark'
				});
				await screen.getByRole('button', { name: 'Examiner', exact: true }).click();
				await expect
					.element(screen.getByRole('alertdialog', { name: 'Autoriser une seule tentative ?' }))
					.toBeVisible();
				await page.screenshot({
					element: document.body,
					path: '../../../../../docs/work/M002-US-025/evidence/US025-T004-mobile-fr-dark-override.png'
				});
			} finally {
				overwriteGetLocale(() => previousLocale);
			}
		}
	);
});
