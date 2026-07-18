const exactRequirements = {
	APP_TARGET_MODE: 'local_real_provider',
	ENABLE_REAL_MISTRAL_VOXTRAL: 'true',
	ENABLE_REAL_MISTRAL_SUMMARY: 'true',
	US027_FIXTURE_CONSENT_CONFIRMED: 'true',
	US027_FIXTURE_HANDLING_ACKNOWLEDGED: 'true',
	US027_CONTENT_LOGGING_DISABLED: 'true'
};

/** @typedef {Record<string, string | undefined>} RuntimeEnvironment */

/** @param {RuntimeEnvironment} env */
export function resolveUs027WorkerPipelineGate(env) {
	if (
		env.US027_RUN_REAL_PROVIDER_WORKER_PIPELINE !== 'true' ||
		env.US027_PROVIDER_EXECUTION_AUTHORIZED !== 'true'
	) {
		return { status: 'skipped' };
	}

	for (const [name, expected] of Object.entries(exactRequirements)) {
		requireExact(env, name, expected);
	}

	const authorizationId = requirePresent(env, 'US027_PROVIDER_AUTHORIZATION_ID');
	requirePresent(env, 'MISTRAL_API_KEY');
	const fixturePath = requirePresent(env, 'US027_FIXTURE_LOCAL_PATH');
	if (/^https?:\/\//i.test(fixturePath)) {
		throw new Error('US027_FIXTURE_LOCAL_PATH must be a private local path, not a URL.');
	}

	const fixtureDurationSeconds = positiveNumber(env, 'US027_FIXTURE_DURATION_SECONDS');
	const cumulativeCapEur = positiveNumber(env, 'US027_PROVIDER_CUMULATIVE_CAP_EUR');
	const alreadySpentEur = nonNegativeNumber(env, 'US027_PROVIDER_ALREADY_SPENT_EUR');
	const transcriptionCapEur = positiveNumber(env, 'MISTRAL_TRANSCRIPTION_SPEND_CAP_EUR');
	const summaryCapEur = positiveNumber(env, 'MISTRAL_SUMMARY_SPEND_CAP_EUR');
	const plannedEnvelopeEur = monetarySum(
		minorUnitCeiling(transcriptionCapEur),
		minorUnitCeiling(summaryCapEur)
	);

	if (monetarySum(alreadySpentEur, plannedEnvelopeEur) > cumulativeCapEur) {
		throw new Error('US027 cumulative provider cap would be exceeded before dispatch.');
	}

	return {
		status: 'authorized',
		authorizationId,
		alreadySpentEur,
		cumulativeCapEur,
		plannedEnvelopeEur,
		fixtureDurationSeconds,
		fixturePath
	};
}

/** @param {string} composeProject */
export function us027ComposeCleanupContract(composeProject) {
	return {
		downArguments: ['down', '--volumes', '--remove-orphans', '--rmi', 'local'],
		imageNames: [`${composeProject}-app:latest`, `${composeProject}-worker:latest`]
	};
}

/**
 * @param {RuntimeEnvironment} env
 * @param {string} name
 * @param {string} expected
 */
function requireExact(env, name, expected) {
	if (env[name] !== expected) {
		throw new Error(`${name}=${expected} is required for the authorized US027 worker gate.`);
	}
}

/**
 * @param {RuntimeEnvironment} env
 * @param {string} name
 */
function requirePresent(env, name) {
	const value = env[name]?.trim();
	if (value === undefined || value === '') {
		throw new Error(`${name} is required for the authorized US027 worker gate.`);
	}
	return value;
}

/**
 * @param {RuntimeEnvironment} env
 * @param {string} name
 */
function positiveNumber(env, name) {
	const value = Number(requirePresent(env, name));
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(`${name} must be a positive finite number.`);
	}
	return value;
}

/**
 * @param {RuntimeEnvironment} env
 * @param {string} name
 */
function nonNegativeNumber(env, name) {
	const value = Number(requirePresent(env, name));
	if (!Number.isFinite(value) || value < 0) {
		throw new Error(`${name} must be a non-negative finite number.`);
	}
	return value;
}

/** @param {number[]} values */
function monetarySum(...values) {
	return Math.round(values.reduce((sum, value) => sum + value, 0) * 1_000_000) / 1_000_000;
}

/** @param {number} value */
function minorUnitCeiling(value) {
	return Math.ceil(value * 100) / 100;
}
