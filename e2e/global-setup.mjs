import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import pg from 'pg';

import { hostDatabaseUrl, localRuntimeEnv } from '../scripts/runtime-env.mjs';
import { waitForRequiredDatabaseSchema } from './runtime-schema-readiness.mjs';

const { Client } = pg;

export default async function globalSetup() {
	if (
		process.env.PLAYWRIGHT_SKIP_WEB_SERVER === 'true' ||
		process.env.PLAYWRIGHT_SKIP_STACK === 'true'
	) {
		return;
	}

	const root = process.cwd();
	const appUrl = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:56001';
	const appUrlPort = portFromUrl(appUrl);
	const explicitAppPort = process.env.E2E_APP_PORT?.trim();
	if (explicitAppPort !== undefined && explicitAppPort !== appUrlPort) {
		throw new Error(
			`PLAYWRIGHT_BASE_URL port (${appUrlPort}) must match E2E_APP_PORT (${explicitAppPort}).`
		);
	}
	const appPort = explicitAppPort ?? appUrlPort;
	const postgresPort = process.env.MEMENTOS_POSTGRES_PORT?.trim() || '56032';
	const provider = process.env.E2E_PROVIDER ?? 'fake';
	const authMode = process.env.E2E_AUTH_MODE ?? 'fake_local';
	const runtimeMode =
		process.env.E2E_RUNTIME_MODE ??
		(provider === 'mistral' || authMode === 'better_auth' ? 'local_real_provider' : 'fake_local');
	const composeProject = process.env.E2E_COMPOSE_PROJECT?.trim() || `mementos-e2e-${process.pid}`;
	const projectRuntimeRoot = resolveProjectRuntimeRoot(root, composeProject);
	const statePath =
		process.env.E2E_RUNTIME_STATE_PATH ??
		path.join(root, 'test-results', 'e2e-runtime', `${composeProject}.json`);
	const appBuildPath = path.join(projectRuntimeRoot, 'app');
	const workerBuildPath = path.join(projectRuntimeRoot, 'worker');
	const svelteKitOutPath = path.join(projectRuntimeRoot, 'svelte-kit');
	const privateStorageRoot = path.join(projectRuntimeRoot, 'private-storage');
	const commonEnv =
		runtimeMode === 'local_real_provider'
			? {
					...process.env,
					...localRuntimeEnv({
						provider,
						authMode,
						appUrl,
						postgresPort: Number(postgresPort),
						privateStorageRoot,
						root
					}),
					PLAYWRIGHT_BASE_URL: appUrl,
					MEMENTOS_POSTGRES_PORT: postgresPort
				}
			: {
					...process.env,
					APP_TARGET_MODE: 'fake_local',
					ENABLE_REAL_BETTER_AUTH: 'false',
					BETTER_AUTH_SECRET: '',
					ENABLE_REAL_MISTRAL_VOXTRAL: 'false',
					ENABLE_REAL_MISTRAL_SUMMARY: 'false',
					MISTRAL_API_KEY: '',
					SESSION_PROCESSING_WORKER_ENABLED: 'false',
					SESSION_PROCESSING_QUEUE_ADAPTER: 'fake_local',
					CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER: 'fake_local',
					US020_CONTENT_LOGGING_DISABLED: 'true',
					US020_RUN_REAL_PROVIDER_E2E: 'false',
					BODY_SIZE_LIMIT: 'Infinity',
					ORIGIN: appUrl,
					PLAYWRIGHT_BASE_URL: appUrl,
					MEMENTOS_POSTGRES_PORT: postgresPort
				};
	const buildEnv = {
		...commonEnv,
		MEMENTOS_APP_BUILD_DIR: appBuildPath,
		MEMENTOS_SVELTEKIT_OUT_DIR: svelteKitOutPath,
		MEMENTOS_WORKER_BUILD_DIR: workerBuildPath
	};

	mkdirSync(privateStorageRoot, { recursive: true });
	mkdirSync(path.dirname(statePath), { recursive: true });

	const state = {
		composeProject,
		statePath,
		projectRuntimeRoot,
		privateStorageRoot,
		appBuildPath,
		appEntryPath: path.join(appBuildPath, 'index.js'),
		workerBuildPath,
		workerEntryPath: path.join(workerBuildPath, 'worker-entry.js'),
		svelteKitOutPath,
		appPid: null,
		workerPid: null
	};
	let app = null;
	let worker = null;

	try {
		writeRuntimeState(state);
		runSync(
			'docker',
			[
				'compose',
				'--project-name',
				composeProject,
				'-f',
				'compose.local.yml',
				'up',
				'-d',
				'postgres'
			],
			commonEnv
		);
		runSync('npm', ['run', 'build:local-container'], buildEnv);

		if (runtimeMode === 'local_real_provider') {
			worker = spawn('node', [state.workerEntryPath], {
				cwd: root,
				env: {
					...commonEnv,
					SESSION_PROCESSING_WORKER_ENABLED: 'true',
					DATABASE_URL: hostDatabaseUrl(postgresPort)
				},
				stdio: 'inherit'
			});
			state.workerPid = worker.pid ?? null;
			writeRuntimeState(state);
			globalThis.__MEMENTOS_E2E_RUNTIME__ = { app, worker, state };
			await waitForRequiredDatabaseSchema({
				processHandle: worker,
				checkSchema: () => isRequiredSchemaReady(hostDatabaseUrl(postgresPort))
			});
			await assertStillRunning(worker, 'worker');
		}

		app = spawn('node', [state.appEntryPath], {
			cwd: root,
			env: {
				...commonEnv,
				HOST: '127.0.0.1',
				PORT: String(appPort),
				ORIGIN: appUrl,
				SESSION_PROCESSING_WORKER_ENABLED: 'false',
				DATABASE_URL: hostDatabaseUrl(postgresPort)
			},
			stdio: 'inherit'
		});
		state.appPid = app.pid ?? null;
		writeRuntimeState(state);
		globalThis.__MEMENTOS_E2E_RUNTIME__ = { app, worker, state };

		await waitForServer(appUrl, app, 'app');

		globalThis.__MEMENTOS_E2E_RUNTIME__ = { app, worker, state };
		writeRuntimeState(state);
	} catch (error) {
		await cleanupRuntime(state, root, { app, worker });
		throw error;
	}
}

async function isRequiredSchemaReady(connectionString) {
	const client = new Client({ connectionString });
	try {
		await client.connect();
		const result = await client.query(
			"select to_regclass('public.campaign_record_campaigns') as relation"
		);
		return typeof result.rows[0]?.relation === 'string';
	} finally {
		await client.end().catch(() => {});
	}
}

function resolveProjectRuntimeRoot(root, composeProject) {
	if (!/^[a-z0-9][a-z0-9_-]*$/i.test(composeProject)) {
		throw new Error(`E2E_COMPOSE_PROJECT is not a safe project directory name: ${composeProject}`);
	}
	return path.resolve(root, 'test-results', 'e2e-runtime', composeProject);
}

function writeRuntimeState(state) {
	writeFileSync(state.statePath, JSON.stringify(state, null, 2));
}

function portFromUrl(url) {
	const parsed = new URL(url);
	if (parsed.port === '') {
		throw new Error(`PLAYWRIGHT_BASE_URL must include an explicit port: ${url}`);
	}
	return parsed.port;
}

function runSync(command, args, env) {
	const result = spawnSync(command, args, {
		cwd: process.cwd(),
		env,
		stdio: 'inherit'
	});
	if (result.status !== 0) {
		throw new Error(`${command} ${args.join(' ')} failed with ${result.status}.`);
	}
}

async function waitForServer(url, processHandle, name) {
	const startedAt = Date.now();
	let lastError = null;
	while (Date.now() - startedAt < 120_000) {
		if (processHandle.exitCode !== null || processHandle.signalCode !== null) {
			throw new Error(`${name} exited before becoming ready.`);
		}
		try {
			const response = await fetch(url);
			if (response.ok || response.status === 404) {
				return;
			}
		} catch (error) {
			lastError = error;
		}
		await delay(250);
	}
	throw new Error(`${name} did not become ready at ${url}: ${String(lastError)}`);
}

async function assertStillRunning(processHandle, name) {
	await delay(1000);
	if (processHandle.exitCode !== null || processHandle.signalCode !== null) {
		throw new Error(`${name} exited during startup.`);
	}
}

async function cleanupRuntime(state, root, handles = {}) {
	const runtime = globalThis.__MEMENTOS_E2E_RUNTIME__;
	const app = handles.app ?? runtime?.app;
	const worker = handles.worker ?? runtime?.worker;
	await Promise.all([
		app == null ? stopPid(state.appPid) : stopProcess(app),
		worker == null ? stopPid(state.workerPid) : stopProcess(worker)
	]);
	if (state.composeProject) {
		spawnSync(
			'docker',
			[
				'compose',
				'--project-name',
				state.composeProject,
				'-f',
				'compose.local.yml',
				'down',
				'--volumes'
			],
			{
				cwd: root,
				env: process.env,
				stdio: 'inherit'
			}
		);
	}
	removeProjectRuntimeRoot(state, root);
	if (state.statePath) {
		rmSync(state.statePath, { force: true });
	}
}

function removeProjectRuntimeRoot(state, root) {
	if (!state.composeProject || !state.projectRuntimeRoot) {
		return;
	}
	const expectedRoot = resolveProjectRuntimeRoot(root, state.composeProject);
	if (path.resolve(state.projectRuntimeRoot) !== expectedRoot) {
		throw new Error(
			`Refusing to remove unexpected E2E runtime directory: ${state.projectRuntimeRoot}`
		);
	}
	rmSync(expectedRoot, { recursive: true, force: true });
}

function delay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function stopProcess(processHandle) {
	if (processHandle.exitCode !== null || processHandle.signalCode !== null) {
		return;
	}
	processHandle.kill('SIGTERM');
	await new Promise((resolve) => {
		const timer = setTimeout(() => {
			if (processHandle.exitCode === null && processHandle.signalCode === null) {
				processHandle.kill('SIGKILL');
			}
			resolve();
		}, 2000);
		processHandle.once('exit', () => {
			clearTimeout(timer);
			resolve();
		});
	});
}

async function stopPid(pid) {
	if (pid == null || !isProcessRunning(pid)) {
		return;
	}
	sendSignal(pid, 'SIGTERM');
	await delay(2000);
	if (isProcessRunning(pid)) {
		sendSignal(pid, 'SIGKILL');
	}
}

function isProcessRunning(pid) {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}

function sendSignal(pid, signal) {
	try {
		process.kill(pid, signal);
	} catch {
		// The process may have exited between the liveness check and the signal.
	}
}
