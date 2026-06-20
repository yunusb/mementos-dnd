import { randomBytes } from 'node:crypto';
import net from 'node:net';
import { spawn } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

import { assertAuthMode, assertProviderMode, localAppUrl, readOption } from './runtime-env.mjs';

const args = process.argv.slice(2);
const provider = readOption(args, 'provider', process.env.E2E_PROVIDER ?? 'fake');
const authMode = readOption(args, 'auth', process.env.E2E_AUTH_MODE ?? 'fake_local');
assertProviderMode(provider);
assertAuthMode(authMode);

const playwrightArgs = args.filter(
	(arg) => !arg.startsWith('--provider=') && !arg.startsWith('--auth=')
);
const explicitBaseUrl = process.env.PLAYWRIGHT_BASE_URL?.trim();
const explicitBaseUrlPort =
	explicitBaseUrl === undefined ? undefined : portFromUrl(explicitBaseUrl);
const explicitAppPort = process.env.E2E_APP_PORT?.trim();

if (
	explicitBaseUrlPort !== undefined &&
	explicitAppPort !== undefined &&
	explicitBaseUrlPort !== explicitAppPort
) {
	throw new Error(
		`PLAYWRIGHT_BASE_URL port (${explicitBaseUrlPort}) must match E2E_APP_PORT (${explicitAppPort}).`
	);
}

const appPort = explicitAppPort ?? explicitBaseUrlPort ?? String(await getFreePort());
const postgresPort =
	process.env.MEMENTOS_POSTGRES_PORT ?? String(await getFreePort({ exclude: new Set([appPort]) }));
const projectName =
	process.env.E2E_COMPOSE_PROJECT ??
	`mementos-e2e-${process.pid}-${randomBytes(4).toString('hex')}`;
const statePath =
	process.env.E2E_RUNTIME_STATE_PATH ??
	path.join(process.cwd(), 'test-results', 'e2e-runtime', `${projectName}.json`);
const appUrl = explicitBaseUrl ?? localAppUrl(appPort);
const fakeProviderEnv =
	provider === 'fake'
		? {
				ENABLE_REAL_MISTRAL_VOXTRAL: 'false',
				ENABLE_REAL_MISTRAL_SUMMARY: 'false',
				MISTRAL_API_KEY: '',
				US020_RUN_REAL_PROVIDER_E2E: 'false'
			}
		: {
				US020_RUN_REAL_PROVIDER_E2E: process.env.US020_RUN_REAL_PROVIDER_E2E ?? 'false'
			};
const fakeAuthEnv =
	authMode === 'fake_local'
		? {
				ENABLE_REAL_BETTER_AUTH: 'false',
				BETTER_AUTH_SECRET: ''
			}
		: {};

const child = spawn('npx', ['playwright', 'test', ...playwrightArgs], {
	cwd: process.cwd(),
	stdio: 'inherit',
	env: {
		...process.env,
		...fakeProviderEnv,
		...fakeAuthEnv,
		E2E_PROVIDER: provider,
		E2E_AUTH_MODE: authMode,
		E2E_APP_PORT: appPort,
		MEMENTOS_POSTGRES_PORT: postgresPort,
		E2E_COMPOSE_PROJECT: projectName,
		E2E_RUNTIME_STATE_PATH: statePath,
		PLAYWRIGHT_BASE_URL: appUrl
	}
});

child.on('exit', (code, signal) => {
	if (signal !== null) {
		process.kill(process.pid, signal);
		return;
	}
	process.exitCode = code ?? 1;
});

function portFromUrl(url) {
	const parsed = new URL(url);
	if (parsed.port === '') {
		throw new Error(`PLAYWRIGHT_BASE_URL must include an explicit port: ${url}`);
	}
	return parsed.port;
}

function getFreePort({ exclude = new Set() } = {}) {
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.unref();
		server.on('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const address = server.address();
			if (address === null || typeof address === 'string') {
				server.close(() => reject(new Error('Could not allocate a local port.')));
				return;
			}
			const port = address.port;
			if (exclude.has(String(port))) {
				server.close(() => {
					getFreePort({ exclude }).then(resolve, reject);
				});
				return;
			}
			server.close(() => resolve(port));
		});
	});
}
