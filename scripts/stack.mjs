import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import {
	composeRuntimeEnv,
	hostDatabaseUrl,
	localAppUrl,
	localRuntimeEnv,
	readOption
} from './runtime-env.mjs';

const root = process.cwd();
const args = process.argv.slice(2);
const command = args[0] ?? 'help';
const optionArgs = args.slice(1);

try {
	if (command === 'dev') {
		await runDevStack();
	} else if (command === 'compose') {
		runComposeStack();
	} else if (command === 'down') {
		runComposeDown();
	} else {
		printUsage();
		process.exitCode = command === 'help' ? 0 : 1;
	}
} catch (error) {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
}

async function runDevStack() {
	const provider = readOption(optionArgs, 'provider', process.env.MEMENTOS_PROVIDER ?? 'fake');
	const appPort = Number(
		readOption(optionArgs, 'app-port', process.env.MEMENTOS_APP_PORT ?? '56000')
	);
	const postgresPort = Number(
		readOption(optionArgs, 'postgres-port', process.env.MEMENTOS_POSTGRES_PORT ?? '56032')
	);
	const appUrl = localAppUrl(appPort);
	const privateStorageRoot =
		process.env.CAMPAIGN_RECORD_PRIVATE_STORAGE_ROOT ??
		path.join(root, '.local', 'private-storage');
	const baseEnv = {
		...process.env,
		...localRuntimeEnv({
			provider,
			appPort,
			postgresPort,
			appUrl,
			privateStorageRoot,
			root
		}),
		MEMENTOS_POSTGRES_PORT: String(postgresPort),
		PLAYWRIGHT_BASE_URL: appUrl
	};

	mkdirSync(privateStorageRoot, { recursive: true });
	runSync('docker', ['compose', '-f', 'compose.local.yml', 'stop', 'app', 'worker'], {
		env: baseEnv,
		allowFailure: true
	});
	runSync('docker', ['compose', '-f', 'compose.local.yml', 'up', '-d', 'postgres'], {
		env: baseEnv
	});
	runSync('npm', ['run', 'build:worker'], { env: baseEnv });

	const children = [];
	let stopping = false;
	const appEnv = {
		...baseEnv,
		HOST: '0.0.0.0',
		PORT: String(appPort),
		SESSION_PROCESSING_WORKER_ENABLED: 'false'
	};
	const workerEnv = {
		...baseEnv,
		SESSION_PROCESSING_WORKER_ENABLED: 'true',
		DATABASE_URL: hostDatabaseUrl(postgresPort)
	};

	console.log(`Starting local dev stack (${provider})`);
	console.log(`  App: ${appUrl}`);
	console.log(`  Postgres: ${hostDatabaseUrl(postgresPort)}`);
	console.log(`  Private storage: ${privateStorageRoot}`);

	children.push(
		spawnChild(
			'worker build watch',
			'npx',
			['vite', 'build', '--config', 'vite.worker.config.ts', '--watch'],
			{
				env: baseEnv
			}
		)
	);
	children.push(
		spawnChild('worker runtime', 'node', ['--watch', 'build-worker/worker-entry.js'], {
			env: workerEnv
		})
	);
	children.push(
		spawnChild(
			'vite dev app',
			'npx',
			['vite', 'dev', '--host', '0.0.0.0', '--port', String(appPort), '--strictPort'],
			{
				env: appEnv
			}
		)
	);

	await new Promise((resolve) => {
		for (const signal of ['SIGINT', 'SIGTERM']) {
			process.once(signal, () => {
				shutdown(signal).then(resolve);
			});
		}
		for (const child of children) {
			child.once('exit', (code, signal) => {
				if (stopping) {
					return;
				}
				console.error(`Local dev stack child exited: ${signal ?? code}`);
				shutdown('child-exit').then(resolve);
			});
		}
	});

	async function shutdown(reason) {
		if (stopping) {
			return;
		}
		stopping = true;
		console.log(`Stopping local dev stack (${reason})`);
		await Promise.all(children.map((child) => stopChild(child)));
	}
}

function runComposeStack() {
	const provider = readOption(optionArgs, 'provider', process.env.MEMENTOS_PROVIDER ?? 'fake');
	const appPort = Number(
		readOption(optionArgs, 'app-port', process.env.MEMENTOS_APP_PORT ?? '56003')
	);
	const postgresPort = Number(
		readOption(optionArgs, 'postgres-port', process.env.MEMENTOS_POSTGRES_PORT ?? '56032')
	);
	const publicUrl = readOption(
		optionArgs,
		'public-url',
		process.env.MEMENTOS_PUBLIC_URL ?? `http://localhost:${appPort}`
	);
	const env = {
		...process.env,
		...composeRuntimeEnv({ provider, appPort, postgresPort, appUrl: publicUrl, root }),
		MEMENTOS_PUBLIC_URL: publicUrl
	};

	runSync(
		'docker',
		['compose', '-f', 'compose.local.yml', 'up', '-d', '--build', 'postgres', 'app', 'worker'],
		{ env }
	);
	console.log(`Local Compose stack (${provider}) is running at ${publicUrl}`);
}

function runComposeDown() {
	runSync('docker', ['compose', '-f', 'compose.local.yml', 'down'], {
		env: { ...process.env }
	});
}

function runSync(commandName, commandArgs, options = {}) {
	const result = spawnSync(commandName, commandArgs, {
		cwd: root,
		env: options.env ?? process.env,
		stdio: 'inherit'
	});
	if (result.status !== 0 && !options.allowFailure) {
		throw new Error(`${commandName} ${commandArgs.join(' ')} failed with ${result.status}.`);
	}
}

function spawnChild(name, commandName, commandArgs, options) {
	const child = spawn(commandName, commandArgs, {
		cwd: root,
		env: options.env,
		stdio: 'inherit'
	});
	child.on('error', (error) => {
		console.error(`${name} failed to start: ${error.message}`);
	});
	return child;
}

async function stopChild(child) {
	if (child.exitCode !== null || child.signalCode !== null) {
		return;
	}
	child.kill('SIGTERM');
	await new Promise((resolve) => {
		const timer = setTimeout(() => {
			if (child.exitCode === null && child.signalCode === null) {
				child.kill('SIGKILL');
			}
			resolve();
		}, 2000);
		child.once('exit', () => {
			clearTimeout(timer);
			resolve();
		});
	});
}

function printUsage() {
	console.log(`Usage:
  npm run stack:dev -- --provider=fake
  npm run stack:dev -- --provider=mistral
  npm run stack:compose -- --provider=fake
  npm run stack:compose -- --provider=mistral
  npm run stack:down

Options:
  --provider=fake|mistral
  --app-port=<port>
  --postgres-port=<port>
  --public-url=<canonical browser origin>`);
}
