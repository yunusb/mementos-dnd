import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { drizzle } from 'drizzle-orm/pglite';

import { authenticatedPerson as campaignRecordPerson } from '$lib/modules/campaign-record/core/domain/entities';
import {
	authenticatedPersonId as campaignRecordPersonId,
	campaignId as campaignRecordCampaignId,
	campaignSessionId as campaignRecordSessionId,
	campaignVocabularyHintId,
	sessionAudioUploadAttemptId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import {
	authenticatedPersonId,
	campaignId,
	campaignSessionId
} from '$lib/modules/membership-and-access/core/domain/value-objects';
import { createMembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/service';
import * as schema from '$lib/server/db/schema';
import { MembershipAndAccessCampaignCreatorMembershipPort } from '$lib/server/modules/campaign-record/infra/campaign-creator-membership-port';
import { FakeCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/fake-session-material-repository';
import { MembershipAndAccessCampaignRecordAccessPort } from '$lib/server/modules/campaign-record/infra/membership-access-port';
import { DrizzleCampaignRecordObservabilitySink } from '$lib/server/modules/campaign-record/infra/observability-drizzle';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { FakeCampaignMembershipReader } from '$lib/server/modules/membership-and-access/infra/fake-membership-reader';
import { DrizzleCampaignMembershipReader } from '$lib/server/modules/membership-and-access/infra/repo-drizzle';

describe('US-001 persistence adapters', () => {
	it('applies US-001 migrations with explicit context-owned tables', async () => {
		expect.hasAssertions();

		const { client } = await createMigratedDatabase();

		const tables = await client.query<{ table_name: string }>(
			`
				select table_name
				from information_schema.tables
				where table_schema = 'public'
				order by table_name
			`
		);

		expect(tables.rows.map((row) => row.table_name)).toEqual(
			expect.arrayContaining([
				'membership_campaign_memberships',
				'campaign_record_campaigns',
				'campaign_record_sessions',
				'campaign_record_session_materials',
				'campaign_record_published_session_records',
				'campaign_record_access_denial_events'
			])
		);
	});

	it('maps persisted membership and session material records into core contracts', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedPersistedUs001Scenario(db);

		const membershipReader = new DrizzleCampaignMembershipReader(db);
		const membershipApi = createMembershipAndAccessServiceApi({
			campaignMemberships: membershipReader
		});
		const campaignRecordRepository = new DrizzleCampaignSessionMaterialRepository(db);
		const campaignRecordApi = createCampaignRecordServiceApi({
			access: new MembershipAndAccessCampaignRecordAccessPort(membershipApi),
			sessionMaterials: campaignRecordRepository,
			publishedRecords: campaignRecordRepository
		});

		const memberMembership = await membershipReader.findCampaignMembership({
			personId: authenticatedPersonId('person-member'),
			campaignId: campaignId('campaign-m001')
		});

		expect(memberMembership).toMatchObject({
			personId: authenticatedPersonId('person-member'),
			campaignId: campaignId('campaign-m001'),
			status: 'active'
		});

		const opened = await campaignRecordApi.openCampaignSession({
			person: campaignRecordPerson(campaignRecordPersonId('person-member')),
			campaignId: campaignRecordCampaignId('campaign-m001'),
			sessionId: campaignRecordSessionId('session-001')
		});

		expect(opened.ok).toBe(true);
		if (!opened.ok) {
			return;
		}
		expect(opened.session.materials.map((material) => material.materialType)).toStrictEqual([
			'raw_audio',
			'draft_transcript',
			'draft_campaign_log',
			'published_session_record'
		]);
		expect(opened.session.materials[0]).toMatchObject({
			materialType: 'raw_audio',
			rawAudio: {
				referenceId: 'raw-audio-session-001',
				fileName: 'session-001.webm',
				contentType: 'audio/webm',
				durationSeconds: 7200
			}
		});
		expect('downloadUrl' in opened.session.materials[0]).toBe(false);

		const denied = await campaignRecordApi.openCampaignSession({
			person: campaignRecordPerson(campaignRecordPersonId('person-non-member')),
			campaignId: campaignRecordCampaignId('campaign-m001'),
			sessionId: campaignRecordSessionId('session-001')
		});

		expect(denied).toStrictEqual({
			ok: false,
			reason: 'access_denied',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource'
		});

		const visible = await campaignRecordApi.listVisibleCampaignSessions({
			person: campaignRecordPerson(campaignRecordPersonId('person-member')),
			campaignId: campaignRecordCampaignId('campaign-m001')
		});

		expect(visible.sessions).toHaveLength(1);
		expect(visible.sessions[0]?.latestPublishedRecord).toMatchObject({
			recordId: 'published-session-record-002',
			versionNumber: 2,
			title: 'The ambush at dawn',
			isOfficial: true
		});
	});

	it('provides fake adapters that satisfy the same core contracts without a database', async () => {
		expect.hasAssertions();

		const ids = {
			personId: authenticatedPersonId('person-member'),
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001')
		};
		const membershipApi = createMembershipAndAccessServiceApi({
			campaignMemberships: new FakeCampaignMembershipReader([
				{
					personId: ids.personId,
					campaignId: ids.campaignId,
					status: 'active'
				}
			])
		});
		const campaignRecordRepository = FakeCampaignSessionMaterialRepository.withSeededSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			title: 'Session 1'
		});
		const campaignRecordApi = createCampaignRecordServiceApi({
			access: new MembershipAndAccessCampaignRecordAccessPort(membershipApi),
			sessionMaterials: campaignRecordRepository,
			publishedRecords: campaignRecordRepository
		});

		const opened = await campaignRecordApi.openCampaignSession({
			person: campaignRecordPerson(campaignRecordPersonId('person-member')),
			campaignId: campaignRecordCampaignId('campaign-m001'),
			sessionId: campaignRecordSessionId('session-001')
		});

		expect(opened.ok).toBe(true);
		if (!opened.ok) {
			return;
		}
		expect(opened.session.materials.map((material) => material.materialType)).toStrictEqual([
			'raw_audio',
			'draft_transcript',
			'draft_campaign_log',
			'published_session_record'
		]);
	});

	it('persists campaign creation, creator membership, and session creation for the local start flow', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const membershipRepository = new DrizzleCampaignMembershipReader(db);
		const membershipApi = createMembershipAndAccessServiceApi({
			campaignMemberships: membershipRepository,
			campaignMembershipWrites: membershipRepository
		});
		const campaignRepository = new DrizzleCampaignSessionMaterialRepository(db);
		const campaignRecordApi = createCampaignRecordServiceApi({
			access: new MembershipAndAccessCampaignRecordAccessPort(membershipApi),
			campaignStarts: campaignRepository,
			creatorMemberships: new MembershipAndAccessCampaignCreatorMembershipPort(membershipApi),
			sessionMaterials: campaignRepository,
			publishedRecords: campaignRepository,
			clock: {
				now: () => '2026-06-20T10:00:00.000Z'
			},
			ids: {
				nextCampaignId: () => campaignRecordCampaignId('campaign-start-flow'),
				nextCampaignSessionId: () => campaignRecordSessionId('session-start-flow'),
				nextSessionAudioUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
				nextCampaignVocabularyHintId: () => campaignVocabularyHintId('hint-unused')
			}
		});

		const createdCampaign = await campaignRecordApi.createCampaign({
			person: campaignRecordPerson(campaignRecordPersonId('person-local-creator')),
			title: '  Ashen Coast  '
		});

		expect(createdCampaign).toStrictEqual({
			ok: true,
			campaign: {
				campaignId: campaignRecordCampaignId('campaign-start-flow'),
				title: 'Ashen Coast'
			}
		});
		await expect(
			membershipRepository.findCampaignMembership({
				personId: authenticatedPersonId('person-local-creator'),
				campaignId: campaignId('campaign-start-flow')
			})
		).resolves.toMatchObject({
			personId: authenticatedPersonId('person-local-creator'),
			campaignId: campaignId('campaign-start-flow'),
			status: 'active'
		});

		await expect(
			campaignRecordApi.listVisibleCampaigns({
				person: campaignRecordPerson(campaignRecordPersonId('person-local-creator'))
			})
		).resolves.toStrictEqual({
			campaigns: [
				{
					campaignId: campaignRecordCampaignId('campaign-start-flow'),
					title: 'Ashen Coast'
				}
			]
		});

		const createdSession = await campaignRecordApi.createCampaignSession({
			person: campaignRecordPerson(campaignRecordPersonId('person-local-creator')),
			campaignId: campaignRecordCampaignId('campaign-start-flow'),
			title: 'Session zero'
		});

		expect(createdSession).toStrictEqual({
			ok: true,
			session: {
				campaignId: campaignRecordCampaignId('campaign-start-flow'),
				sessionId: campaignRecordSessionId('session-start-flow'),
				title: 'Session zero'
			}
		});
		await expect(
			campaignRecordApi.openCampaignSession({
				person: campaignRecordPerson(campaignRecordPersonId('person-local-creator')),
				campaignId: campaignRecordCampaignId('campaign-start-flow'),
				sessionId: campaignRecordSessionId('session-start-flow')
			})
		).resolves.toStrictEqual({
			ok: true,
			session: {
				campaignId: campaignRecordCampaignId('campaign-start-flow'),
				sessionId: campaignRecordSessionId('session-start-flow'),
				title: 'Session zero',
				materials: [],
				processingStatus: null,
				processingActivation: null
			}
		});
	});

	it('wires Drizzle campaign creation with creator membership writes', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const membershipRepository = new DrizzleCampaignMembershipReader(db);
		const campaignRecordApi = createDrizzleCampaignRecordServiceApi(db, {
			clock: {
				now: () => '2026-06-20T10:00:00.000Z'
			},
			nextCampaignId: () => campaignRecordCampaignId('campaign-wired-start-flow'),
			nextCampaignSessionId: () => campaignRecordSessionId('session-unused'),
			nextUploadAttemptId: () => sessionAudioUploadAttemptId('upload-unused'),
			nextVocabularyHintId: () => campaignVocabularyHintId('hint-unused')
		});

		await expect(
			campaignRecordApi.createCampaign({
				person: campaignRecordPerson(campaignRecordPersonId('person-better-auth-user')),
				title: '  Better Auth Table  '
			})
		).resolves.toStrictEqual({
			ok: true,
			campaign: {
				campaignId: campaignRecordCampaignId('campaign-wired-start-flow'),
				title: 'Better Auth Table'
			}
		});
		await expect(
			membershipRepository.findCampaignMembership({
				personId: authenticatedPersonId('person-better-auth-user'),
				campaignId: campaignId('campaign-wired-start-flow')
			})
		).resolves.toMatchObject({
			personId: authenticatedPersonId('person-better-auth-user'),
			campaignId: campaignId('campaign-wired-start-flow'),
			status: 'active'
		});
	});

	it('records redacted access-denial operational records in Postgres', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const observability = new DrizzleCampaignRecordObservabilitySink(db, {
			createEventId: () => 'access-denial-001',
			now: () => '2026-06-07T00:00:00.000Z'
		});

		await observability.recordAccessDenied({
			personId: campaignRecordPersonId('person-non-member'),
			campaignId: campaignRecordCampaignId('campaign-m001'),
			sessionId: campaignRecordSessionId('session-001'),
			targetType: 'campaign_material',
			materialType: 'draft_campaign_log',
			action: 'read',
			accessReason: 'not_campaign_member',
			denialBehavior: 'conceal_resource',
			failureClass: 'authorization_denied'
		});

		const records = await db.select().from(schema.campaignRecordAccessDenialEvents);

		expect(records).toStrictEqual([
			{
				id: 'access-denial-001',
				personId: 'person-non-member',
				campaignId: 'campaign-m001',
				sessionId: 'session-001',
				targetType: 'campaign_material',
				materialType: 'draft_campaign_log',
				action: 'read',
				accessReason: 'not_campaign_member',
				denialBehavior: 'conceal_resource',
				failureClass: 'authorization_denied',
				createdAt: '2026-06-07T00:00:00.000Z'
			}
		]);

		const serialized = JSON.stringify(records);
		expect(serialized).not.toContain('A draft transcript for the table.');
		expect(serialized).not.toContain('The party crossed the old bridge.');
		expect(serialized).not.toContain('Latest official account.');
		expect(serialized).not.toContain('raw-audio-session-001');
	});
});

type Us001TestDatabase = ReturnType<typeof drizzle<typeof schema>>;

async function createMigratedDatabase() {
	const client = new PGlite();
	const db = drizzle(client, { schema });
	const migrationFiles = [
		'../db/migrations/0001_us001_access_materials.sql',
		'../db/migrations/0002_campaign_record_access_denial_events.sql',
		'../db/migrations/0003_us002_uploads.sql',
		'../db/migrations/0004_us003_vocabulary_hints.sql',
		'../db/migrations/0005_us005_processing_status.sql',
		'../db/migrations/0006_us006_draft_transcripts.sql',
		'../db/migrations/0007_us007_draft_campaign_logs.sql',
		'../db/migrations/0008_us013_campaign_log_draft_revisions.sql',
		'../db/migrations/0009_us015_publication_snapshots.sql',
		'../db/migrations/0010_us016_correction_drafts.sql',
		'../db/migrations/0011_us017_corrected_publications.sql',
		'../db/migrations/0012_us018_unpublished_session_deletions.sql',
		'../db/migrations/0013_us019_abandoned_processing_state.sql',
		'../db/migrations/0014_us019_abandoned_processing_columns.sql'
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

async function seedPersistedUs001Scenario(db: Us001TestDatabase) {
	await db.insert(schema.membershipCampaignMemberships).values({
		personId: 'person-member',
		campaignId: 'campaign-m001',
		status: 'active'
	});
	await db.insert(schema.campaignRecordCampaigns).values({
		id: 'campaign-m001',
		title: 'M001 Campaign'
	});
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: 'campaign-m001',
		id: 'session-001',
		title: 'Session 1'
	});
	await db.insert(schema.campaignRecordSessionMaterials).values([
		{
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			materialType: 'raw_audio',
			rawAudioReferenceId: 'raw-audio-session-001',
			rawAudioFileName: 'session-001.webm',
			rawAudioContentType: 'audio/webm',
			rawAudioDurationSeconds: 7200
		},
		{
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			materialType: 'draft_transcript',
			transcriptContent: 'A draft transcript for the table.',
			transcriptLanguage: 'fr',
			transcriptUpdatedAt: '2026-06-06T18:30:00.000Z'
		},
		{
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			materialType: 'draft_campaign_log',
			campaignLogTitle: 'The ambush at dawn',
			campaignLogContent: 'The party crossed the old bridge.',
			campaignLogUpdatedAt: '2026-06-06T19:00:00.000Z'
		},
		{
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			materialType: 'published_session_record'
		}
	]);
	await db.insert(schema.campaignRecordPublishedSessionRecords).values([
		{
			id: 'published-session-record-001',
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			versionNumber: 1,
			title: 'The first account',
			body: 'Earlier official account.',
			publishedAt: '2026-06-06T19:00:00.000Z'
		},
		{
			id: 'published-session-record-002',
			campaignId: 'campaign-m001',
			sessionId: 'session-001',
			versionNumber: 2,
			title: 'The ambush at dawn',
			body: 'Latest official account.',
			publishedAt: '2026-06-06T19:30:00.000Z'
		}
	]);

	const nonMemberDecision = await createMembershipAndAccessServiceApi({
		campaignMemberships: new DrizzleCampaignMembershipReader(db)
	}).authorizeCampaignMaterialAccess({
		person: authenticatedPerson(authenticatedPersonId('person-non-member')),
		material: {
			campaignId: campaignId('campaign-m001'),
			sessionId: campaignSessionId('session-001'),
			materialType: 'draft_campaign_log'
		},
		action: 'read'
	});

	expect(nonMemberDecision).toMatchObject({
		allowed: false,
		reason: 'not_campaign_member',
		denialBehavior: 'conceal_resource'
	});
}
