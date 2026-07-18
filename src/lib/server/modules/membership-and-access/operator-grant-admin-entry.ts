import { createPostgresDrizzleConnection } from '$lib/server/db/postgres';

import {
	operatorGrantAdminActions,
	runOperatorGrantAdminCommand,
	type OperatorGrantAdminAction
} from './operator-grant-admin';

void main().catch(() => {
	console.error(JSON.stringify({ ok: false, reason: 'operator_grant_admin_command_failed' }));
	process.exitCode = 1;
});

async function main(): Promise<void> {
	const action = requiredAction(process.env.OPERATOR_GRANT_ACTION);
	const actorPersonId = requiredEnvironment('OPERATOR_GRANT_ACTOR_PERSON_ID');
	const personId = requiredEnvironment('OPERATOR_GRANT_PERSON_ID');
	const databaseUrl = requiredEnvironment('DATABASE_URL');
	const connection = createPostgresDrizzleConnection(databaseUrl);

	try {
		const result = await runOperatorGrantAdminCommand({
			db: connection.db,
			action,
			actorPersonId,
			personId
		});
		console.log(JSON.stringify(result));
		if (!result.ok) process.exitCode = 2;
	} finally {
		await connection.close();
	}
}

function requiredAction(value: string | undefined): OperatorGrantAdminAction {
	if (
		value === undefined ||
		!operatorGrantAdminActions.includes(value as OperatorGrantAdminAction)
	) {
		throw new Error('Invalid administrative action.');
	}
	return value as OperatorGrantAdminAction;
}

function requiredEnvironment(name: string): string {
	const value = process.env[name]?.trim();
	if (value === undefined || value === '') throw new Error(`${name} is required.`);
	return value;
}
