import { existsSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

export default async function globalTeardown() {
	if (
		process.env.PLAYWRIGHT_SKIP_WEB_SERVER === 'true' ||
		process.env.PLAYWRIGHT_SKIP_STACK === 'true'
	) {
		return;
	}

	const root = process.cwd();
	const runtime = globalThis.__MEMENTOS_E2E_RUNTIME__;
	const state = runtime?.state ?? readStateFile();
	await Promise.all([
		runtime?.app == null ? stopPid(state?.appPid) : stopProcess(runtime.app),
		runtime?.worker == null ? stopPid(state?.workerPid) : stopProcess(runtime.worker)
	]);

	if (state?.composeProject) {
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
	if (state?.statePath) {
		rmSync(state.statePath, { force: true });
	}
}

function resolveProjectRuntimeRoot(root, composeProject) {
	if (!/^[a-z0-9][a-z0-9_-]*$/i.test(composeProject)) {
		throw new Error(`E2E_COMPOSE_PROJECT is not a safe project directory name: ${composeProject}`);
	}
	return path.resolve(root, 'test-results', 'e2e-runtime', composeProject);
}

function removeProjectRuntimeRoot(state, root) {
	if (!state?.composeProject || !state.projectRuntimeRoot) {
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

function readStateFile() {
	const statePath = process.env.E2E_RUNTIME_STATE_PATH;
	if (statePath === undefined || !existsSync(statePath)) {
		return null;
	}
	return JSON.parse(readFileSync(statePath, 'utf8'));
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

function delay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
