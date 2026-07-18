import { describe, expect, it, vi } from 'vitest';

import { registerLocaleChangeGuard, requestInterfaceLocaleChange } from './locale-switch';

describe('requestInterfaceLocaleChange', () => {
	it('applies an accepted locale change exactly once', async () => {
		const applyLocale = vi.fn(async () => undefined);

		const changed = await requestInterfaceLocaleChange('en', applyLocale);

		expect(changed).toBe(true);
		expect(applyLocale).toHaveBeenCalledOnce();
		expect(applyLocale).toHaveBeenCalledWith('en');
	});

	it('does not apply a locale change rejected by an active guard', async () => {
		const applyLocale = vi.fn(async () => undefined);
		const unregister = registerLocaleChangeGuard(async () => false);

		try {
			const changed = await requestInterfaceLocaleChange('en', applyLocale);

			expect(changed).toBe(false);
			expect(applyLocale).not.toHaveBeenCalled();
		} finally {
			unregister();
		}
	});

	it('removes a guard when its owner is destroyed', async () => {
		const applyLocale = vi.fn(async () => undefined);
		const unregister = registerLocaleChangeGuard(() => false);
		unregister();

		const changed = await requestInterfaceLocaleChange('en', applyLocale);

		expect(changed).toBe(true);
		expect(applyLocale).toHaveBeenCalledWith('en');
	});

	it('rejects a duplicate request while a guarded locale change is unresolved', async () => {
		const applyLocale = vi.fn(async () => undefined);
		let resolveGuard: ((accepted: boolean) => void) | undefined;
		const guardedDecision = new Promise<boolean>((resolve) => {
			resolveGuard = resolve;
		});
		const unregister = registerLocaleChangeGuard(() => guardedDecision);

		try {
			const firstRequest = requestInterfaceLocaleChange('fr', applyLocale);
			const duplicateRequest = requestInterfaceLocaleChange('en', applyLocale);
			expect(applyLocale).not.toHaveBeenCalled();

			resolveGuard?.(true);
			expect(await firstRequest).toBe(true);
			expect(await duplicateRequest).toBe(false);
			expect(applyLocale).toHaveBeenCalledOnce();
			expect(applyLocale).toHaveBeenCalledWith('fr');
		} finally {
			unregister();
		}
	});
});
