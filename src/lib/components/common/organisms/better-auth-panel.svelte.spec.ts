import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import BetterAuthPanel from './better-auth-panel.svelte';

describe('BetterAuthPanel', () => {
	it('does not block the workspace when Better Auth is not enabled', async () => {
		expect.hasAssertions();

		const onAuthenticatedChange = vi.fn();
		const screen = await render(BetterAuthPanel, {
			loadSession: async () => ({ status: 'unavailable' }),
			onAuthenticatedChange
		});

		await expect.element(screen.getByText('Table member identity')).not.toBeInTheDocument();
		expect(onAuthenticatedChange).toHaveBeenCalledWith(true);
	});

	it('shows a local identity form when Better Auth has no session', async () => {
		expect.hasAssertions();

		const onAuthenticatedChange = vi.fn();
		const screen = await render(BetterAuthPanel, {
			loadSession: async () => ({ status: 'unauthenticated' }),
			onAuthenticatedChange
		});

		await expect
			.element(screen.getByRole('heading', { name: 'Table member identity' }))
			.toBeVisible();
		await expect.element(screen.getByLabelText('Display name')).toBeVisible();
		await expect.element(screen.getByLabelText('Email')).toBeVisible();
		await expect.element(screen.getByLabelText('Password')).toBeVisible();
		expect(onAuthenticatedChange).toHaveBeenCalledWith(false);
	});

	it('exposes the selected identity mode and updates the form when members choose sign in', async () => {
		expect.hasAssertions();

		const screen = await render(BetterAuthPanel, {
			loadSession: async () => ({ status: 'unauthenticated' })
		});

		const createAccountMode = screen.getByRole('button', { name: 'Create account' }).first();
		const signInMode = screen.getByRole('button', { name: 'Sign in' }).first();

		await expect.element(createAccountMode).toHaveAttribute('aria-pressed', 'true');
		await expect.element(signInMode).toHaveAttribute('aria-pressed', 'false');

		await signInMode.click();

		await expect.element(createAccountMode).toHaveAttribute('aria-pressed', 'false');
		await expect.element(signInMode).toHaveAttribute('aria-pressed', 'true');
		await expect.element(screen.getByLabelText('Display name')).not.toBeInTheDocument();
		await expect
			.element(screen.getByLabelText('Password'))
			.toHaveAttribute('autocomplete', 'current-password');
	});

	it('submits a local sign-up and reports authentication', async () => {
		expect.hasAssertions();

		const submitAuth = vi.fn(async () => ({ ok: true }));
		const onAuthenticatedChange = vi.fn();
		const onAuthenticated = vi.fn();
		const screen = await render(BetterAuthPanel, {
			loadSession: async () => ({ status: 'unauthenticated' }),
			submitAuth,
			onAuthenticatedChange,
			onAuthenticated
		});

		await screen.getByLabelText('Display name').fill('Dev Member');
		await screen.getByLabelText('Email').fill('dev@example.test');
		await screen.getByLabelText('Password').fill('correct horse battery staple');
		await screen.getByRole('button', { name: 'Create account' }).last().click();

		expect(submitAuth).toHaveBeenCalledWith({
			mode: 'sign_up',
			name: 'Dev Member',
			email: 'dev@example.test',
			password: 'correct horse battery staple'
		});
		expect(onAuthenticatedChange).toHaveBeenLastCalledWith(true);
		expect(onAuthenticated).toHaveBeenCalled();
		await expect.element(screen.getByText('Signed in as dev@example.test')).toBeVisible();
	});
});
