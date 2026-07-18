# Operator Grant Bootstrap And Recovery Runbook

## Purpose

This procedure grants or revokes global processing-safety authority through the explicit local administrative driver. It never grants campaign membership and is not exposed through a public route. Command output contains only action, outcome/reason, revision, and fully redacted identity placeholders; it never prints raw person IDs, database URLs, tokens, sessions, or campaign facts.

## Preconditions

1. Use a trusted local shell with direct access to the target PostgreSQL deployment.
2. Confirm migrations have completed through `0023_us025_operator_grants.sql`.
3. Back up the database before bootstrap or recovery in a non-disposable environment.
4. Identify the existing Better Auth subject IDs for the administrative actor and intended operator. The command fails closed if either subject does not exist.
5. Keep `DATABASE_URL` and raw subject IDs out of committed files and shared logs.

## Actions And Safety Rules

- `bootstrap` is valid only when no Operator Grant history exists. It establishes the first active operator.
- `grant` requires the administrative actor to have a current active Operator Grant. It grants or idempotently confirms the target.
- `revoke` requires the administrative actor to have a current active Operator Grant. It revokes or idempotently confirms revocation.
- `recover` is valid only when Operator Grant history exists and no active operator remains. It is the explicit lockout-recovery path.
- Grant/revoke writes compare the actor's current grant revision and the target revision in the same transaction that persists the new grant and audit fact.
- Bootstrap/recovery serializes through the global Membership and Access administration scope, so two initial operators cannot be established concurrently.

## Execute

Set the values only in the trusted shell process, then run the fixed command:

```sh
export DATABASE_URL='postgres://…'
export OPERATOR_GRANT_ACTION='bootstrap'
export OPERATOR_GRANT_ACTOR_PERSON_ID='existing-better-auth-subject'
export OPERATOR_GRANT_PERSON_ID='existing-better-auth-subject'
npm run operator:grant
unset OPERATOR_GRANT_ACTION OPERATOR_GRANT_ACTOR_PERSON_ID OPERATOR_GRANT_PERSON_ID
```

For later administration, change only `OPERATOR_GRANT_ACTION` to `grant`, `revoke`, or `recover` and set actor/target subject IDs appropriately. Do not use `recover` while any current operator exists.

Successful output resembles:

```json
{"ok":true,"action":"bootstrap","outcome":"bootstrapped","personReference":"[redacted]","actorReference":"[redacted]","revision":1}
```

A safe denial returns a stable reason and masked references. Unexpected failures return only `operator_grant_admin_command_failed` and a non-zero exit code.

## Verify And Recover

1. Re-run the same action only to confirm idempotent behavior; it must not append a duplicate audit fact.
2. Resolve the subject through the operator-authority application API on a fresh request or restart. Do not infer authority from Better Auth roles or a prior browser session.
3. Verify the access ledger contains the attributed event and revision. Do not query or export campaign tables for this procedure.
4. If every operator was revoked, use `recover` with a trusted existing Better Auth administrative actor. Recovery refuses to run if an active grant exists or no prior grant history exists.
5. If the schema or identity check fails, repair migrations or Better Auth identity first; do not insert grant rows manually or disable constraints.
