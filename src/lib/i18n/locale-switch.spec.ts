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
});
