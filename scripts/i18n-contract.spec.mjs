import assert from 'node:assert/strict';
import test from 'node:test';

import { enforceCatalogContract, validateCatalogContract } from './i18n-contract.mjs';

test('accepts complete compatible French and English catalogs', () => {
	const issues = validateCatalogContract({
		fr: { greeting_name: 'Bonjour {name}', save: 'Enregistrer' },
		en: { greeting_name: 'Hello {name}', save: 'Save' }
	});

	assert.deepEqual(issues, []);
	assert.doesNotThrow(() => enforceCatalogContract(issues));
});

test('rejects missing, empty, invalid, and incompatible messages', () => {
	const issues = validateCatalogContract({
		fr: {
			greeting_name: 'Bonjour {name}',
			empty_message: '',
			'Invalid key': 'Valeur',
			french_only: 'Seulement français'
		},
		en: {
			greeting_name: 'Hello {username}',
			empty_message: 'Not empty',
			'Invalid key': 'Value',
			english_only: 'English only'
		}
	});

	assert.deepEqual(
		issues.map(({ rule, key }) => ({ rule, key })),
		[
			{ rule: 'empty-message', key: 'empty_message' },
			{ rule: 'missing-message', key: 'english_only' },
			{ rule: 'missing-message', key: 'french_only' },
			{ rule: 'incompatible-inputs', key: 'greeting_name' },
			{ rule: 'invalid-key', key: 'Invalid key' }
		]
	);
	assert.throws(() => enforceCatalogContract(issues), /Interface catalog contract failed/);
});
