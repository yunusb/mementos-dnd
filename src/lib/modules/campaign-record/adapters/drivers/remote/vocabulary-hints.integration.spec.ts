import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import { getAuthenticatedCallerFromEvent } from '$lib/server/auth/fake-local';
import {
	createDrizzleCampaignRecordServiceApi,
	createFakeUs002CampaignRecordServiceApi
} from '$lib/server/modules/campaign-record/wiring';
import * as schema from '$lib/server/db/schema';
import {
	campaignVocabularyHintId,
	type CampaignVocabularyHintId
} from '$lib/modules/campaign-record/core/domain/value-objects';

import { createCampaignVocabularyHintRemoteHandlers } from './vocabulary-hints.adapter';
import {
	addCampaignVocabularyHint,
	editCampaignVocabularyHint,
	listCampaignVocabularyHints,
	removeCampaignVocabularyHint
} from './vocabulary-hints.remote';

describe('Campaign Record vocabulary-hints remote driver adapter', () => {
	it('exports SvelteKit remote functions for US-003 vocabulary hints', () => {
		expect.hasAssertions();

		expect(remoteTypeOf(listCampaignVocabularyHints)).toBe('query');
		expect(remoteTypeOf(addCampaignVocabularyHint)).toBe('command');
		expect(remoteTypeOf(editCampaignVocabularyHint)).toBe('command');
		expect(remoteTypeOf(removeCampaignVocabularyHint)).toBe('command');
	});

	it('rejects invalid transport input before extracting the caller', async () => {
		expect.hasAssertions();

		let callerExtractions = 0;
		const handlers = createCampaignVocabularyHintRemoteHandlers({
			campaignRecord: createFakeUs002CampaignRecordServiceApi(),
			getCaller: async () => {
				callerExtractions += 1;
				return { personId: 'person-member' };
			}
		});

		await expect(
			handlers.addCampaignVocabularyHint({ campaignId: '', text: 'Strahd' })
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		expect(callerExtractions).toBe(0);
	});

	it('extracts a fake local caller and lets a member list, add, edit, and remove hints', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const handlers = createHandlers({
			getCaller: async () =>
				getAuthenticatedCallerFromEvent({
					locals: {},
					request: new Request('http://local.test', {
						headers: { 'x-mementos-person-id': 'person-member' }
					})
				})
		});

		await expect(
			handlers.listCampaignVocabularyHints({ campaignId: ids.campaignId })
		).resolves.toStrictEqual({
			ok: true,
			hints: []
		});

		const added = await handlers.addCampaignVocabularyHint({
			campaignId: ids.campaignId,
			text: '  Strahd von Zarovich  '
		});

		expect(added).toMatchObject({
			ok: true,
			hint: {
				hintId: ids.firstHintId,
				campaignId: ids.campaignId,
				text: 'Strahd von Zarovich',
				createdBy: 'person-member',
				updatedBy: 'person-member'
			}
		});

		const edited = await handlers.editCampaignVocabularyHint({
			campaignId: ids.campaignId,
			hintId: ids.firstHintId,
			text: 'Comte Strahd von Zarovich'
		});

		expect(edited).toMatchObject({
			ok: true,
			hint: {
				hintId: ids.firstHintId,
				campaignId: ids.campaignId,
				text: 'Comte Strahd von Zarovich',
				createdBy: 'person-member',
				updatedBy: 'person-member'
			}
		});

		await expect(
			handlers.removeCampaignVocabularyHint({
				campaignId: ids.campaignId,
				hintId: ids.firstHintId
			})
		).resolves.toStrictEqual({
			ok: true,
			hintId: ids.firstHintId
		});
		await expect(
			handlers.listCampaignVocabularyHints({ campaignId: ids.campaignId })
		).resolves.toStrictEqual({
			ok: true,
			hints: []
		});
	});

	it('maps non-member and unauthenticated access to UI-safe denials', async () => {
		expect.hasAssertions();

		const nonMemberHandlers = createHandlers({
			getCaller: async () => ({ personId: 'person-non-member' })
		});
		const unauthenticatedHandlers = createHandlers({
			getCaller: async () => null
		});

		await expect(
			nonMemberHandlers.listCampaignVocabularyHints({ campaignId: 'campaign-m001' })
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});
		await expect(
			unauthenticatedHandlers.addCampaignVocabularyHint({
				campaignId: 'campaign-m001',
				text: 'Barovie'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
	});

	it('denies every non-member vocabulary-hints remote operation without leaking private materials', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const handlers = createHandlers({
			getCaller: async () => ({ personId: 'person-non-member' })
		});

		const deniedResults = await Promise.all([
			handlers.listCampaignVocabularyHints({ campaignId: ids.campaignId }),
			handlers.addCampaignVocabularyHint({
				campaignId: ids.campaignId,
				text: 'Barovie'
			}),
			handlers.editCampaignVocabularyHint({
				campaignId: ids.campaignId,
				hintId: ids.firstHintId,
				text: 'Comte Strahd von Zarovich'
			}),
			handlers.removeCampaignVocabularyHint({
				campaignId: ids.campaignId,
				hintId: ids.firstHintId
			})
		]);

		expect(deniedResults).toStrictEqual([
			accessDeniedForNonMember(),
			accessDeniedForNonMember(),
			accessDeniedForNonMember(),
			accessDeniedForNonMember()
		]);
		expectNoPrivateCampaignMaterialLeak(deniedResults);
	});

	it('maps blank and missing-hint mutations to UI-safe failure codes', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const handlers = createHandlers({
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.addCampaignVocabularyHint({
				campaignId: ids.campaignId,
				text: '   '
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'INVALID_INPUT'
		});
		await expect(
			handlers.editCampaignVocabularyHint({
				campaignId: ids.campaignId,
				hintId: ids.firstHintId,
				text: 'Barovie'
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'HINT_NOT_FOUND'
		});
		await expect(
			handlers.removeCampaignVocabularyHint({
				campaignId: ids.campaignId,
				hintId: ids.firstHintId
			})
		).resolves.toStrictEqual({
			ok: false,
			code: 'HINT_NOT_FOUND'
		});
	});

	it('does not expose private campaign materials in vocabulary-hints responses', async () => {
		expect.hasAssertions();

		const ids = testIds();
		const handlers = createHandlers({
			getCaller: async () => ({ personId: 'person-member' })
		});

		const result = await handlers.addCampaignVocabularyHint({
			campaignId: ids.campaignId,
			text: 'Barovie'
		});
		const serialized = JSON.stringify(result);

		expect(result.ok).toBe(true);
		expect(serialized).not.toContain('raw_audio');
		expect(serialized).not.toContain('draft_transcript');
		expect(serialized).not.toContain('draft_campaign_log');
		expect(serialized).not.toContain('published_session_record');
		expect(serialized).not.toContain('private/raw-audio');
		expect(serialized).not.toContain('downloadUrl');
		expect(serialized).not.toMatch(/https?:\/\//);
		expect(serialized).not.toContain('raw audio bytes');
	});

	it('works through Drizzle-backed server wiring with a migrated database', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await db.insert(schema.campaignRecordCampaigns).values({
			id: 'campaign-m001',
			title: 'Curse of Strahd'
		});
		await db.insert(schema.membershipCampaignMemberships).values({
			personId: 'person-member',
			campaignId: 'campaign-m001',
			status: 'active'
		});
		const handlers = createCampaignVocabularyHintRemoteHandlers({
			campaignRecord: createDrizzleCampaignRecordServiceApi(db, {
				clock: { now: () => '2026-06-08T12:30:00.000Z' },
				nextVocabularyHintId: () => campaignVocabularyHintId('vocabulary-hint-drizzle')
			}),
			getCaller: async () => ({ personId: 'person-member' })
		});

		await expect(
			handlers.addCampaignVocabularyHint({
				campaignId: 'campaign-m001',
				text: 'Ireena Kolyana'
			})
		).resolves.toMatchObject({
			ok: true,
			hint: {
				hintId: 'vocabulary-hint-drizzle',
				campaignId: 'campaign-m001',
				text: 'Ireena Kolyana'
			}
		});
		await expect(
			handlers.listCampaignVocabularyHints({ campaignId: 'campaign-m001' })
		).resolves.toMatchObject({
			ok: true,
			hints: [
				{
					hintId: 'vocabulary-hint-drizzle',
					text: 'Ireena Kolyana'
				}
			]
		});
	});
});

function createHandlers(input: {
	getCaller: () => { personId: string } | null | Promise<{ personId: string } | null>;
}) {
	return createCampaignVocabularyHintRemoteHandlers({
		campaignRecord: createFakeUs002CampaignRecordServiceApi({
			clock: { now: () => '2026-06-08T12:00:00.000Z' },
			nextVocabularyHintId: createSequentialHintId()
		}),
		getCaller: input.getCaller
	});
}

function accessDeniedForNonMember() {
	return {
		ok: false,
		code: 'ACCESS_DENIED',
		accessReason: 'not_campaign_member',
		denialBehavior: 'conceal_resource'
	} as const;
}

function expectNoPrivateCampaignMaterialLeak(value: unknown) {
	const serialized = JSON.stringify(value);

	expect(serialized).not.toContain('raw_audio');
	expect(serialized).not.toContain('draft_transcript');
	expect(serialized).not.toContain('draft_campaign_log');
	expect(serialized).not.toContain('published_session_record');
	expect(serialized).not.toContain('private/raw-audio');
	expect(serialized).not.toContain('downloadUrl');
	expect(serialized).not.toMatch(/https?:\/\//);
	expect(serialized).not.toContain('raw audio bytes');
	expect(serialized).not.toContain('A draft transcript for the table.');
	expect(serialized).not.toContain('The party crossed the old bridge.');
	expect(serialized).not.toContain('Latest official account.');
}

function createSequentialHintId() {
	let nextId = 1;

	return (): CampaignVocabularyHintId =>
		campaignVocabularyHintId(`vocabulary-hint-${String(nextId++).padStart(3, '0')}`);
}

function testIds() {
	return {
		campaignId: 'campaign-m001',
		firstHintId: 'vocabulary-hint-001'
	};
}

function remoteTypeOf(remoteFunction: unknown): string | undefined {
	return (remoteFunction as { __?: { type?: string } }).__?.type;
}

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'../../../../../server/db/migrations/0001_us001_access_materials.sql',
		'../../../../../server/db/migrations/0002_campaign_record_access_denial_events.sql',
		'../../../../../server/db/migrations/0003_us002_uploads.sql',
		'../../../../../server/db/migrations/0004_us003_vocabulary_hints.sql'
	];

	for (const migrationFile of migrationFiles) {
		const migrationSql = await readFile(
			fileURLToPath(new URL(migrationFile, import.meta.url)),
			'utf8'
		);
		await client.exec(migrationSql);
	}

	return { client, db };
}
