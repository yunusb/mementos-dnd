import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';

import {
	draftCampaignLogMaterial,
	draftTranscriptMaterial
} from '$lib/modules/campaign-record/core/domain/entities';
import {
	campaignId,
	campaignSessionId
} from '$lib/modules/campaign-record/core/domain/value-objects';
import { createCampaignRecordServiceApi } from '$lib/modules/campaign-record/core/service';
import { denyAllCampaignRecordSpi } from '$lib/modules/campaign-record/core/spi';
import { createCampaignRecordRemoteHandlers } from '$lib/modules/campaign-record/adapters/drivers/remote/session-materials.adapter';
import { createDrizzleCampaignRecordServiceApi } from '$lib/server/modules/campaign-record/wiring';
import { DrizzleCampaignSessionMaterialRepository } from '$lib/server/modules/campaign-record/infra/repo-drizzle';
import * as schema from '$lib/server/db/schema';
import { createBetterAuthServer, createBetterAuthSessionReader } from './better-auth-server';
import { getAuthenticatedCallerForRuntimeTarget, type RuntimeAuthEvent } from './runtime';
import {
	handleBetterAuthRouteRequest,
	populateBetterAuthLocalForRequest,
	type BetterAuthSvelteKitRuntime
} from './sveltekit-runtime';
import type { RuntimeEnvironment } from '$lib/server/runtime-target-config';

const realBetterAuthEnv: RuntimeEnvironment = {
	APP_TARGET_MODE: 'local_real_provider',
	ENABLE_REAL_BETTER_AUTH: 'true',
	BETTER_AUTH_SECRET: 'test-secret-with-enough-entropy-for-local-validation',
	BETTER_AUTH_URL: 'http://localhost:56000',
	BETTER_AUTH_DATABASE_ADAPTER: 'drizzle_postgres'
};

describe('US-020 Better Auth route access for Campaign Record materials', () => {
	it('accepts configured trusted origins for browser email sign-up forms', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		const auth = createBetterAuthServer({
			db,
			secret: 'test-secret-with-enough-entropy-for-local-validation',
			baseURL: 'http://127.0.0.1:56000',
			trustedOrigins: ['http://100.96.7.111:56000']
		});
		const runtime = {
			auth,
			sessionReader: createBetterAuthSessionReader(auth)
		};

		const response = await handleBetterAuthRouteRequest(
			new Request('http://127.0.0.1:56000/api/auth/sign-up/email', {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
					origin: 'http://100.96.7.111:56000'
				},
				body: JSON.stringify({
					name: 'Trusted Network Member',
					email: 'trusted-network-member@example.test',
					password: 'correct horse battery staple'
				})
			}),
			async () => runtime
		);

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toMatchObject({
			user: {
				email: 'trusted-network-member@example.test'
			}
		});
	});

	it('uses a Better Auth HTTP session for member reads while denying non-member and unauthenticated reads', async () => {
		expect.hasAssertions();

		const { db } = await createMigratedDatabase();
		await seedCampaignRecordMaterials(db);
		const auth = createBetterAuthServer({
			db,
			secret: 'test-secret-with-enough-entropy-for-local-validation',
			baseURL: 'http://localhost:56000'
		});
		const runtime = {
			auth,
			sessionReader: createBetterAuthSessionReader(auth)
		};

		const member = await signUpThroughRoute(runtime, {
			name: 'Campaign Member',
			email: 'campaign-member@example.test'
		});
		await db.insert(schema.membershipCampaignMemberships).values({
			personId: member.userId,
			campaignId: 'campaign-m001',
			status: 'active',
			createdAt: '2026-06-19T09:00:00.000Z'
		});
		const nonMember = await signUpThroughRoute(runtime, {
			name: 'Non Member',
			email: 'non-member@example.test'
		});

		const campaignRecord = createDrizzleCampaignRecordServiceApi(db);
		const memberEvent = createAuthEvent({ headers: { cookie: member.cookie } });
		await populateBetterAuthLocalForRequest(memberEvent, async () => runtime);
		const memberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: () =>
				getAuthenticatedCallerForRuntimeTarget(memberEvent, {
					env: realBetterAuthEnv
				})
		});

		const memberSession = await memberHandlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-us020-route-proof'
		});
		expect(memberSession.ok).toBe(true);
		if (!memberSession.ok) {
			throw new Error('member session should be readable');
		}
		expect(memberSession.session.materials.map((material) => material.materialType)).toEqual(
			expect.arrayContaining(['draft_transcript', 'draft_campaign_log'])
		);
		const transcript = memberSession.session.materials.find(
			(material) => material.materialType === 'draft_transcript'
		);
		const campaignLog = memberSession.session.materials.find(
			(material) => material.materialType === 'draft_campaign_log'
		);
		expect(transcript).toMatchObject({
			materialType: 'draft_transcript',
			transcript: {
				segments: [expect.objectContaining({ startOffsetSeconds: 0, endOffsetSeconds: 4 })]
			}
		});
		expect(campaignLog).toMatchObject({
			materialType: 'draft_campaign_log',
			campaignLog: {
				schemaVersion: 'campaign_log.v1',
				sections: expect.objectContaining({
					recap: expect.any(Object),
					keyEvents: expect.any(Array),
					npcsEncountered: expect.any(Array),
					locationsVisited: expect.any(Array),
					questUpdates: expect.any(Array),
					lootRewards: expect.any(Array),
					characterMoments: expect.any(Array),
					unresolvedQuestions: expect.any(Array),
					nextSessionHooks: expect.any(Array)
				})
			}
		});

		const memberList = await memberHandlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});
		expect(memberList).toMatchObject({
			ok: true,
			sessions: [expect.objectContaining({ sessionId: 'session-us020-route-proof' })]
		});
		expect(JSON.stringify(memberList)).not.toContain('route proof transcript');
		expect(JSON.stringify(memberList)).not.toContain('route proof campaign log');

		const nonMemberEvent = createAuthEvent({ headers: { cookie: nonMember.cookie } });
		await populateBetterAuthLocalForRequest(nonMemberEvent, async () => runtime);
		const nonMemberHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: () =>
				getAuthenticatedCallerForRuntimeTarget(nonMemberEvent, {
					env: realBetterAuthEnv
				})
		});
		const unauthenticatedHandlers = createCampaignRecordRemoteHandlers({
			campaignRecord,
			getCaller: () =>
				getAuthenticatedCallerForRuntimeTarget(createAuthEvent(), {
					env: realBetterAuthEnv
				})
		});

		const nonMemberSession = await nonMemberHandlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-us020-route-proof'
		});
		const unauthenticatedSession = await unauthenticatedHandlers.openCampaignSession({
			campaignId: 'campaign-m001',
			sessionId: 'session-us020-route-proof'
		});
		const nonMemberSearch = await nonMemberHandlers.searchDraftTranscript({
			campaignId: 'campaign-m001',
			sessionId: 'session-us020-route-proof',
			term: 'route proof'
		});
		const unauthenticatedList = await unauthenticatedHandlers.listVisibleCampaignSessions({
			campaignId: 'campaign-m001'
		});

		expect(nonMemberSession).toMatchObject({
			ok: false,
			code: 'ACCESS_DENIED',
			denialBehavior: 'conceal_resource'
		});
		expect(unauthenticatedSession).toMatchObject({
			ok: false,
			code: 'ACCESS_DENIED',
			accessReason: 'unauthenticated',
			denialBehavior: 'conceal_resource'
		});
		expect(nonMemberSearch).toMatchObject({
			ok: false,
			code: 'ACCESS_DENIED',
			denialBehavior: 'conceal_resource'
		});
		expect(unauthenticatedList).toStrictEqual({ ok: true, sessions: [] });

		const deniedPayloads = JSON.stringify({
			nonMemberSession,
			unauthenticatedSession,
			nonMemberSearch,
			unauthenticatedList
		});
		expect(deniedPayloads).not.toContain('route proof transcript');
		expect(deniedPayloads).not.toContain('route proof campaign log');
		expect(deniedPayloads).not.toContain('raw-audio-route-proof');
	});
});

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
		'../db/migrations/0014_us019_abandoned_processing_columns.sql',
		'../db/migrations/0015_us020_processing_queue.sql',
		'../db/migrations/0016_us020_audio_chunks.sql',
		'../db/migrations/0017_us020_audio_chunk_provider_metadata.sql',
		'../db/migrations/0018_us020_campaign_log_generation_attempts.sql',
		'../db/migrations/0019_us020_better_auth_identity.sql'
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

async function seedCampaignRecordMaterials(db: ReturnType<typeof drizzle<typeof schema>>) {
	await db.insert(schema.campaignRecordCampaigns).values({
		id: 'campaign-m001',
		title: 'Campaign M001',
		createdAt: '2026-06-19T08:55:00.000Z'
	});
	await db.insert(schema.campaignRecordSessions).values({
		campaignId: 'campaign-m001',
		id: 'session-us020-route-proof',
		title: 'US-020 route proof session',
		createdAt: '2026-06-19T08:56:00.000Z'
	});

	const materials = new DrizzleCampaignSessionMaterialRepository(db);
	const materialWriter = createCampaignRecordServiceApi({
		...denyAllCampaignRecordSpi,
		draftTranscripts: materials,
		draftCampaignLogs: materials
	});
	await materialWriter.storeDraftTranscript({
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-us020-route-proof'),
		transcript: draftTranscriptMaterial({
			language: 'fr',
			updatedAt: '2026-06-19T09:01:00.000Z',
			sourceRawAudioReferenceId: 'raw-audio-route-proof',
			segments: [
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 4,
					speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
					text: 'route proof transcript'
				}
			]
		}).transcript
	});
	await materialWriter.storeDraftCampaignLog({
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-us020-route-proof'),
		campaignLog: draftCampaignLogMaterial({
			schemaVersion: 'campaign_log.v1',
			language: 'fr',
			updatedAt: '2026-06-19T09:02:00.000Z',
			sourceTranscriptReferenceId: 'transcript-route-proof',
			sections: {
				recap: { description: 'route proof campaign log' },
				keyEvents: [],
				npcsEncountered: [],
				locationsVisited: [],
				questUpdates: [],
				lootRewards: [],
				characterMoments: [],
				unresolvedQuestions: [],
				nextSessionHooks: []
			},
			uncertainties: []
		}).campaignLog
	});
}

async function signUpThroughRoute(
	runtime: BetterAuthSvelteKitRuntime,
	input: { name: string; email: string }
): Promise<{ userId: string; cookie: string }> {
	const response = await handleBetterAuthRouteRequest(
		new Request('http://localhost:56000/api/auth/sign-up/email', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				name: input.name,
				email: input.email,
				password: 'correct horse battery staple'
			})
		}),
		async () => runtime
	);
	expect(response.status).toBe(200);

	const body = (await response.json()) as { user: { id: string } };
	return {
		userId: body.user.id,
		cookie: cookieHeaderFromResponse(response)
	};
}

function createAuthEvent(input: { headers?: Record<string, string> } = {}): RuntimeAuthEvent {
	const headers = new Headers(input.headers ?? {});

	return {
		locals: {},
		request: { headers },
		cookies: {
			get: (name) => readCookie(headers.get('cookie') ?? '', name)
		}
	};
}

function cookieHeaderFromResponse(response: Response): string {
	const cookieHeaders =
		(response.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ??
		[response.headers.get('set-cookie')].filter((value): value is string => value !== null);

	return cookieHeaders.map((cookie) => cookie.split(';')[0]).join('; ');
}

function readCookie(cookieHeader: string, name: string): string | undefined {
	const prefix = `${name}=`;
	return cookieHeader
		.split(';')
		.map((value) => value.trim())
		.find((value) => value.startsWith(prefix))
		?.slice(prefix.length);
}
