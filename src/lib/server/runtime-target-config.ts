import type {
	AudioChunkPolicyConfiguration,
	AudioChunkProviderCapability
} from '$lib/modules/session-processing/core/chunking';

export type RuntimeTargetMode = 'fake_local' | 'local_real_provider' | 'hetzner';
export type RuntimeExecutionMode =
	| 'fake_local'
	| 'local_real_provider'
	| 'deployment_target_placeholder';
export type RuntimeEnvironment = Record<string, string | undefined>;

export interface RuntimeTargetConfig {
	mode: RuntimeTargetMode;
	execution: RuntimeExecutionMode;
	auth:
		| { provider: 'fake_local' }
		| {
				provider: 'better_auth';
				secretPresent: true;
				urlPresent: true;
				databaseAdapter: 'drizzle_postgres';
		  };
	transcription:
		| { provider: 'fake_local' }
		| {
				provider: 'mistral_voxtral';
				model: string;
				audioMinuteCap: number;
				pricePerAudioMinuteEur: number;
				spendCapEur: number;
				apiKeyPresent: true;
				providerCapability?: AudioChunkProviderCapability;
				chunkPolicy?: AudioChunkPolicyConfiguration;
		  };
	summary:
		| { provider: 'fake_local' }
		| {
				provider: 'mistral';
				model: 'mistral-small-2603';
				outputTokenCap: number;
				inputPricePerMillionTokensEur: number;
				cachedInputPriceMultiplier: number;
				outputPricePerMillionTokensEur: number;
				spendCapEur: number;
				apiKeyPresent: true;
		  };
	fixture:
		| { enabled: false }
		| {
				enabled: true;
				fixtureId: string;
				localPath: string;
				maxAudioMinutes: number;
				maxSpendEur: number;
				consentConfirmed: true;
				handlingAcknowledged: true;
		  };
	worker: { enabled: boolean };
	queue: { adapter: 'fake_local' | 'postgres' };
	storage: { adapter: 'fake_local' | 'private_local' | 's3_compatible' };
	redaction: { contentLoggingDisabled: boolean };
	ignoredSecretsPresent: string[];
}

export interface RuntimeTargetConfigError {
	code:
		| 'invalid_target_mode'
		| 'invalid_boolean_value'
		| 'missing_required_secret'
		| 'missing_required_value'
		| 'invalid_numeric_value'
		| 'numeric_value_exceeds_cap'
		| 'real_gate_requires_local_real_provider_mode'
		| 'deployment_target_execution_not_implemented'
		| 'invalid_summary_model'
		| 'invalid_better_auth_url'
		| 'invalid_auth_database_adapter'
		| 'invalid_queue_adapter'
		| 'invalid_storage_adapter'
		| 'real_fixture_requires_true_gate'
		| 'real_fixture_requires_postgres_queue'
		| 'real_fixture_requires_private_storage'
		| 'real_fixture_requires_real_provider_gate'
		| 'invalid_fixture_local_path';
	variable: string;
	message: string;
}

export type RuntimeTargetConfigResult =
	| { ok: true; config: RuntimeTargetConfig }
	| { ok: false; errors: RuntimeTargetConfigError[] };

const TARGET_MODES = ['fake_local', 'local_real_provider', 'hetzner'] as const;
const SECRET_VARIABLES = ['MISTRAL_API_KEY', 'BETTER_AUTH_SECRET'] as const;
const SUMMARY_MODEL = 'mistral-small-2603';
const MAX_US020_AUDIO_MINUTES = 360;
const MAX_US020_SPEND_EUR = 12;
const MAX_US020_SUMMARY_OUTPUT_TOKENS = 12000;
const MAX_US020_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR = 1;
const MAX_US020_SUMMARY_PRICE_PER_MILLION_TOKENS_EUR = 100;
const MAX_US020_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER = 1;

type RealGateVariable =
	| 'ENABLE_REAL_BETTER_AUTH'
	| 'ENABLE_REAL_MISTRAL_VOXTRAL'
	| 'ENABLE_REAL_MISTRAL_SUMMARY'
	| 'ENABLE_REAL_SESSION_FIXTURE';

interface ParsedBooleanGate {
	variable: RealGateVariable | 'SESSION_PROCESSING_WORKER_ENABLED';
	enabled: boolean;
}

export function parseRuntimeTargetConfig(env: RuntimeEnvironment): RuntimeTargetConfigResult {
	const errors: RuntimeTargetConfigError[] = [];
	const mode = parseTargetMode(env, errors);
	const execution = getExecutionMode(mode);
	const betterAuth = parseBooleanGate(env, 'ENABLE_REAL_BETTER_AUTH', errors);
	const voxtral = parseBooleanGate(env, 'ENABLE_REAL_MISTRAL_VOXTRAL', errors);
	const summary = parseBooleanGate(env, 'ENABLE_REAL_MISTRAL_SUMMARY', errors);
	const fixture = parseBooleanGate(env, 'ENABLE_REAL_SESSION_FIXTURE', errors);
	const worker = parseBooleanGate(env, 'SESSION_PROCESSING_WORKER_ENABLED', errors);
	const queueAdapter = parseQueueAdapter(env, errors);
	const storageAdapter = parseStorageAdapter(env, errors);
	const contentLoggingDisabled = readBoolean(env, 'US020_CONTENT_LOGGING_DISABLED', errors, true);
	const gates = [betterAuth, voxtral, summary, fixture];

	validateModeForRealGates(mode, gates, errors);

	const auth = buildAuthConfig(env, mode, betterAuth.enabled, errors);
	const transcription = buildTranscriptionConfig(env, mode, voxtral.enabled, errors);
	const summaryConfig = buildSummaryConfig(env, mode, summary.enabled, errors);
	const fixtureConfig = buildFixtureConfig(env, mode, fixture.enabled, {
		voxtralEnabled: voxtral.enabled,
		summaryEnabled: summary.enabled,
		workerEnabled: worker.enabled,
		queueAdapter,
		storageAdapter,
		contentLoggingDisabled,
		errors
	});

	if (errors.length > 0) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		config: {
			mode,
			execution,
			auth,
			transcription,
			summary: summaryConfig,
			fixture: fixtureConfig,
			worker: { enabled: worker.enabled },
			queue: { adapter: queueAdapter },
			storage: { adapter: storageAdapter },
			redaction: { contentLoggingDisabled },
			ignoredSecretsPresent: getIgnoredSecretsPresent(env, mode)
		}
	};
}

function parseTargetMode(
	env: RuntimeEnvironment,
	errors: RuntimeTargetConfigError[]
): RuntimeTargetMode {
	const raw = readTrimmed(env, 'APP_TARGET_MODE') ?? 'fake_local';
	if (isRuntimeTargetMode(raw)) {
		return raw;
	}

	errors.push({
		code: 'invalid_target_mode',
		variable: 'APP_TARGET_MODE',
		message: `Unsupported runtime target mode "${raw}".`
	});
	return 'fake_local';
}

function getExecutionMode(mode: RuntimeTargetMode): RuntimeExecutionMode {
	if (mode === 'fake_local') {
		return 'fake_local';
	}
	if (mode === 'local_real_provider') {
		return 'local_real_provider';
	}
	return 'deployment_target_placeholder';
}

function isRuntimeTargetMode(value: string): value is RuntimeTargetMode {
	return TARGET_MODES.includes(value as RuntimeTargetMode);
}

function parseBooleanGate(
	env: RuntimeEnvironment,
	variable: ParsedBooleanGate['variable'],
	errors: RuntimeTargetConfigError[]
): ParsedBooleanGate {
	return {
		variable,
		enabled: readBoolean(env, variable, errors, false)
	};
}

function readBoolean(
	env: RuntimeEnvironment,
	variable: string,
	errors: RuntimeTargetConfigError[],
	defaultValue: boolean
): boolean {
	const raw = readTrimmed(env, variable);
	if (raw === undefined) {
		return defaultValue;
	}
	if (raw === 'true') {
		return true;
	}
	if (raw === 'false') {
		return false;
	}

	errors.push({
		code: 'invalid_boolean_value',
		variable,
		message: `${variable} must be "true" or "false".`
	});
	return defaultValue;
}

function validateModeForRealGates(
	mode: RuntimeTargetMode,
	gates: ParsedBooleanGate[],
	errors: RuntimeTargetConfigError[]
): void {
	for (const gate of gates) {
		if (!gate.enabled) {
			continue;
		}
		if (mode === 'local_real_provider') {
			continue;
		}

		errors.push({
			code:
				mode === 'fake_local'
					? 'real_gate_requires_local_real_provider_mode'
					: 'deployment_target_execution_not_implemented',
			variable: gate.variable,
			message:
				mode === 'fake_local'
					? `${gate.variable} requires APP_TARGET_MODE=local_real_provider.`
					: `${gate.variable} is not implemented for ${mode} target mode yet.`
		});
	}
}

function buildAuthConfig(
	env: RuntimeEnvironment,
	mode: RuntimeTargetMode,
	enabled: boolean,
	errors: RuntimeTargetConfigError[]
): RuntimeTargetConfig['auth'] {
	if (mode !== 'local_real_provider' || !enabled) {
		return { provider: 'fake_local' };
	}

	requireSecret(env, 'BETTER_AUTH_SECRET', errors);
	const url = requireNonEmpty(env, 'BETTER_AUTH_URL', errors);
	if (url !== '' && !isHttpUrl(url)) {
		errors.push({
			code: 'invalid_better_auth_url',
			variable: 'BETTER_AUTH_URL',
			message: 'BETTER_AUTH_URL must be an absolute http(s) URL.'
		});
	}
	const databaseAdapter = requireNonEmpty(env, 'BETTER_AUTH_DATABASE_ADAPTER', errors);
	if (databaseAdapter !== '' && databaseAdapter !== 'drizzle_postgres') {
		errors.push({
			code: 'invalid_auth_database_adapter',
			variable: 'BETTER_AUTH_DATABASE_ADAPTER',
			message: 'BETTER_AUTH_DATABASE_ADAPTER must be drizzle_postgres for US-020.'
		});
	}

	return {
		provider: 'better_auth',
		secretPresent: true,
		urlPresent: true,
		databaseAdapter: 'drizzle_postgres'
	};
}

function buildTranscriptionConfig(
	env: RuntimeEnvironment,
	mode: RuntimeTargetMode,
	enabled: boolean,
	errors: RuntimeTargetConfigError[]
): RuntimeTargetConfig['transcription'] {
	if (mode !== 'local_real_provider' || !enabled) {
		return { provider: 'fake_local' };
	}

	requireSecret(env, 'MISTRAL_API_KEY', errors);
	const model = requireNonEmpty(env, 'MISTRAL_VOXTRAL_MODEL', errors);
	const audioMinuteCap = requirePositiveNumber(
		env,
		'MISTRAL_TRANSCRIPTION_AUDIO_MINUTE_CAP',
		MAX_US020_AUDIO_MINUTES,
		errors
	);
	const pricePerAudioMinuteEur = requirePositiveNumber(
		env,
		'MISTRAL_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR',
		MAX_US020_TRANSCRIPTION_PRICE_PER_AUDIO_MINUTE_EUR,
		errors
	);
	const spendCapEur = requirePositiveNumber(
		env,
		'MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR',
		MAX_US020_SPEND_EUR,
		errors
	);
	const providerMaxRequestDurationSeconds = readOptionalPositiveNumber(
		env,
		'MISTRAL_TRANSCRIPTION_PROVIDER_MAX_REQUEST_SECONDS',
		MAX_US020_AUDIO_MINUTES * 60,
		errors
	);
	const chunkPolicy = buildTranscriptionChunkPolicy(env, errors);

	return {
		provider: 'mistral_voxtral',
		model,
		audioMinuteCap,
		pricePerAudioMinuteEur,
		spendCapEur,
		apiKeyPresent: true,
		...(providerMaxRequestDurationSeconds === undefined
			? {}
			: { providerCapability: { maxRequestDurationSeconds: providerMaxRequestDurationSeconds } }),
		...(chunkPolicy === undefined ? {} : { chunkPolicy })
	};
}

function buildTranscriptionChunkPolicy(
	env: RuntimeEnvironment,
	errors: RuntimeTargetConfigError[]
): AudioChunkPolicyConfiguration | undefined {
	const targetChunkDurationSeconds = readOptionalPositiveNumber(
		env,
		'MISTRAL_TRANSCRIPTION_TARGET_CHUNK_SECONDS',
		MAX_US020_AUDIO_MINUTES * 60,
		errors
	);
	const overlapSeconds = readOptionalNonNegativeNumber(
		env,
		'MISTRAL_TRANSCRIPTION_CHUNK_OVERLAP_SECONDS',
		MAX_US020_AUDIO_MINUTES * 60,
		errors
	);
	const safetyMarginSeconds = readOptionalNonNegativeNumber(
		env,
		'MISTRAL_TRANSCRIPTION_CHUNK_SAFETY_MARGIN_SECONDS',
		MAX_US020_AUDIO_MINUTES * 60,
		errors
	);
	const concurrency = readOptionalPositiveInteger(
		env,
		'MISTRAL_TRANSCRIPTION_CHUNK_CONCURRENCY',
		100,
		errors
	);

	if (
		targetChunkDurationSeconds === undefined &&
		overlapSeconds === undefined &&
		safetyMarginSeconds === undefined &&
		concurrency === undefined
	) {
		return undefined;
	}

	return {
		...(targetChunkDurationSeconds === undefined ? {} : { targetChunkDurationSeconds }),
		...(overlapSeconds === undefined ? {} : { overlapSeconds }),
		...(safetyMarginSeconds === undefined ? {} : { safetyMarginSeconds }),
		...(concurrency === undefined ? {} : { concurrency })
	};
}

function buildSummaryConfig(
	env: RuntimeEnvironment,
	mode: RuntimeTargetMode,
	enabled: boolean,
	errors: RuntimeTargetConfigError[]
): RuntimeTargetConfig['summary'] {
	if (mode !== 'local_real_provider' || !enabled) {
		return { provider: 'fake_local' };
	}

	requireSecret(env, 'MISTRAL_API_KEY', errors);
	const model = requireNonEmpty(env, 'MISTRAL_SUMMARY_MODEL', errors);
	if (model !== SUMMARY_MODEL) {
		errors.push({
			code: 'invalid_summary_model',
			variable: 'MISTRAL_SUMMARY_MODEL',
			message: `MISTRAL_SUMMARY_MODEL must be ${SUMMARY_MODEL} for US-020.`
		});
	}
	const outputTokenCap = requirePositiveNumber(
		env,
		'MISTRAL_SUMMARY_OUTPUT_TOKEN_CAP',
		MAX_US020_SUMMARY_OUTPUT_TOKENS,
		errors
	);
	const inputPricePerMillionTokensEur = requirePositiveNumber(
		env,
		'MISTRAL_SUMMARY_INPUT_PRICE_PER_MILLION_TOKENS_EUR',
		MAX_US020_SUMMARY_PRICE_PER_MILLION_TOKENS_EUR,
		errors
	);
	const cachedInputPriceMultiplier = requirePositiveNumber(
		env,
		'MISTRAL_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER',
		MAX_US020_SUMMARY_CACHED_INPUT_PRICE_MULTIPLIER,
		errors
	);
	const outputPricePerMillionTokensEur = requirePositiveNumber(
		env,
		'MISTRAL_SUMMARY_OUTPUT_PRICE_PER_MILLION_TOKENS_EUR',
		MAX_US020_SUMMARY_PRICE_PER_MILLION_TOKENS_EUR,
		errors
	);
	const spendCapEur = requirePositiveNumber(
		env,
		'MISTRAL_SUMMARY_SPEND_CAP_EUR',
		MAX_US020_SPEND_EUR,
		errors
	);

	return {
		provider: 'mistral',
		model: SUMMARY_MODEL,
		outputTokenCap,
		inputPricePerMillionTokensEur,
		cachedInputPriceMultiplier,
		outputPricePerMillionTokensEur,
		spendCapEur,
		apiKeyPresent: true
	};
}

interface FixtureBuildContext {
	voxtralEnabled: boolean;
	summaryEnabled: boolean;
	workerEnabled: boolean;
	queueAdapter: RuntimeTargetConfig['queue']['adapter'];
	storageAdapter: RuntimeTargetConfig['storage']['adapter'];
	contentLoggingDisabled: boolean;
	errors: RuntimeTargetConfigError[];
}

function buildFixtureConfig(
	env: RuntimeEnvironment,
	mode: RuntimeTargetMode,
	enabled: boolean,
	context: FixtureBuildContext
): RuntimeTargetConfig['fixture'] {
	if (mode !== 'local_real_provider' || !enabled) {
		return { enabled: false };
	}

	requireTrueGate(env, 'US020_FIXTURE_CONSENT_CONFIRMED', context.errors);
	requireTrueGate(env, 'US020_FIXTURE_HANDLING_ACKNOWLEDGED', context.errors);
	const fixtureId = requireNonEmpty(env, 'US020_FIXTURE_ID', context.errors);
	const localPath = requireNonEmpty(env, 'US020_FIXTURE_LOCAL_PATH', context.errors);
	if (/^https?:\/\//i.test(localPath)) {
		context.errors.push({
			code: 'invalid_fixture_local_path',
			variable: 'US020_FIXTURE_LOCAL_PATH',
			message: 'US020_FIXTURE_LOCAL_PATH must be a private local path, not a URL.'
		});
	}
	const maxAudioMinutes = requirePositiveNumber(
		env,
		'US020_FIXTURE_MAX_AUDIO_MINUTES',
		MAX_US020_AUDIO_MINUTES,
		context.errors
	);
	const maxSpendEur = requirePositiveNumber(
		env,
		'US020_FIXTURE_MAX_SPEND_EUR',
		MAX_US020_SPEND_EUR,
		context.errors
	);

	if (!context.voxtralEnabled) {
		context.errors.push({
			code: 'real_fixture_requires_real_provider_gate',
			variable: 'ENABLE_REAL_MISTRAL_VOXTRAL',
			message: 'Real fixture execution requires ENABLE_REAL_MISTRAL_VOXTRAL=true.'
		});
	}
	if (!context.summaryEnabled) {
		context.errors.push({
			code: 'real_fixture_requires_real_provider_gate',
			variable: 'ENABLE_REAL_MISTRAL_SUMMARY',
			message: 'Real fixture execution requires ENABLE_REAL_MISTRAL_SUMMARY=true.'
		});
	}
	if (!context.workerEnabled) {
		context.errors.push({
			code: 'real_fixture_requires_true_gate',
			variable: 'SESSION_PROCESSING_WORKER_ENABLED',
			message: 'Real fixture execution requires SESSION_PROCESSING_WORKER_ENABLED=true.'
		});
	}
	if (context.queueAdapter !== 'postgres') {
		context.errors.push({
			code: 'real_fixture_requires_postgres_queue',
			variable: 'SESSION_PROCESSING_QUEUE_ADAPTER',
			message: 'Real fixture execution requires the Postgres queue adapter.'
		});
	}
	if (context.storageAdapter !== 'private_local' && context.storageAdapter !== 's3_compatible') {
		context.errors.push({
			code: 'real_fixture_requires_private_storage',
			variable: 'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER',
			message: 'Real fixture execution requires private local or S3-compatible storage.'
		});
	}
	if (!context.contentLoggingDisabled) {
		context.errors.push({
			code: 'real_fixture_requires_true_gate',
			variable: 'US020_CONTENT_LOGGING_DISABLED',
			message: 'Real fixture execution requires content logging to be disabled.'
		});
	}

	return {
		enabled: true,
		fixtureId,
		localPath,
		maxAudioMinutes,
		maxSpendEur,
		consentConfirmed: true,
		handlingAcknowledged: true
	};
}

function parseQueueAdapter(
	env: RuntimeEnvironment,
	errors: RuntimeTargetConfigError[]
): RuntimeTargetConfig['queue']['adapter'] {
	const raw = readTrimmed(env, 'SESSION_PROCESSING_QUEUE_ADAPTER') ?? 'fake_local';
	if (raw === 'fake_local' || raw === 'postgres') {
		return raw;
	}

	errors.push({
		code: 'invalid_queue_adapter',
		variable: 'SESSION_PROCESSING_QUEUE_ADAPTER',
		message: 'SESSION_PROCESSING_QUEUE_ADAPTER must be fake_local or postgres.'
	});
	return 'fake_local';
}

function parseStorageAdapter(
	env: RuntimeEnvironment,
	errors: RuntimeTargetConfigError[]
): RuntimeTargetConfig['storage']['adapter'] {
	const raw = readTrimmed(env, 'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER') ?? 'fake_local';
	if (raw === 'fake_local' || raw === 'private_local' || raw === 's3_compatible') {
		return raw;
	}

	errors.push({
		code: 'invalid_storage_adapter',
		variable: 'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER',
		message:
			'CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER must be fake_local, private_local, or s3_compatible.'
	});
	return 'fake_local';
}

function requireSecret(
	env: RuntimeEnvironment,
	variable: (typeof SECRET_VARIABLES)[number],
	errors: RuntimeTargetConfigError[]
): void {
	if (readTrimmed(env, variable) === undefined) {
		errors.push({
			code: 'missing_required_secret',
			variable,
			message: `${variable} is required, but its value must not be logged or returned.`
		});
	}
}

function requireNonEmpty(
	env: RuntimeEnvironment,
	variable: string,
	errors: RuntimeTargetConfigError[]
): string {
	const value = readTrimmed(env, variable);
	if (value === undefined) {
		errors.push({
			code: 'missing_required_value',
			variable,
			message: `${variable} is required.`
		});
		return '';
	}
	return value;
}

function requirePositiveNumber(
	env: RuntimeEnvironment,
	variable: string,
	maximum: number,
	errors: RuntimeTargetConfigError[]
): number {
	const value = requireNonEmpty(env, variable, errors);
	if (value === '') {
		return 0;
	}

	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		errors.push({
			code: 'invalid_numeric_value',
			variable,
			message: `${variable} must be a positive number.`
		});
		return 0;
	}
	if (parsed > maximum) {
		errors.push({
			code: 'numeric_value_exceeds_cap',
			variable,
			message: `${variable} must be less than or equal to ${maximum}.`
		});
	}
	return parsed;
}

function readOptionalPositiveNumber(
	env: RuntimeEnvironment,
	variable: string,
	maximum: number,
	errors: RuntimeTargetConfigError[]
): number | undefined {
	const value = readTrimmed(env, variable);
	if (value === undefined) {
		return undefined;
	}
	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		errors.push({
			code: 'invalid_numeric_value',
			variable,
			message: `${variable} must be a positive number.`
		});
		return undefined;
	}
	if (parsed > maximum) {
		errors.push({
			code: 'numeric_value_exceeds_cap',
			variable,
			message: `${variable} must be less than or equal to ${maximum}.`
		});
	}
	return parsed;
}

function readOptionalNonNegativeNumber(
	env: RuntimeEnvironment,
	variable: string,
	maximum: number,
	errors: RuntimeTargetConfigError[]
): number | undefined {
	const value = readTrimmed(env, variable);
	if (value === undefined) {
		return undefined;
	}
	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed < 0) {
		errors.push({
			code: 'invalid_numeric_value',
			variable,
			message: `${variable} must be a non-negative number.`
		});
		return undefined;
	}
	if (parsed > maximum) {
		errors.push({
			code: 'numeric_value_exceeds_cap',
			variable,
			message: `${variable} must be less than or equal to ${maximum}.`
		});
	}
	return parsed;
}

function readOptionalPositiveInteger(
	env: RuntimeEnvironment,
	variable: string,
	maximum: number,
	errors: RuntimeTargetConfigError[]
): number | undefined {
	const parsed = readOptionalPositiveNumber(env, variable, maximum, errors);
	if (parsed === undefined) {
		return undefined;
	}
	if (!Number.isInteger(parsed)) {
		errors.push({
			code: 'invalid_numeric_value',
			variable,
			message: `${variable} must be a positive integer.`
		});
	}
	return parsed;
}

function requireTrueGate(
	env: RuntimeEnvironment,
	variable: string,
	errors: RuntimeTargetConfigError[]
): void {
	if (!readBoolean(env, variable, errors, false)) {
		errors.push({
			code: 'real_fixture_requires_true_gate',
			variable,
			message: `${variable} must be true before real fixture execution.`
		});
	}
}

function readTrimmed(env: RuntimeEnvironment, variable: string): string | undefined {
	const value = env[variable]?.trim();
	return value === '' ? undefined : value;
}

function isHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

function getIgnoredSecretsPresent(
	env: RuntimeEnvironment,
	mode: RuntimeTargetMode
): RuntimeTargetConfig['ignoredSecretsPresent'] {
	if (mode === 'local_real_provider') {
		return [];
	}
	return SECRET_VARIABLES.filter((variable) => readTrimmed(env, variable) !== undefined);
}
