# Runtime Harness

Use this reference for Playwright runtime startup, ports, containers, and cleanup.

## Rules

- Start E2E through `scripts/run-playwright-e2e.mjs` or package scripts that call it.
- Allocate ports per run unless the caller provides `E2E_APP_PORT` and `MEMENTOS_POSTGRES_PORT`.
- Use a unique Docker Compose project name per run through `E2E_COMPOSE_PROJECT`.
- Store transient runtime state under `test-results/e2e-runtime/`; this path is ignored.
- Use `PLAYWRIGHT_SKIP_WEB_SERVER=true` only when an external harness already started the target app.
- Always shut down app, worker, and Compose resources in global teardown.

## Modes

| Setting                                | Meaning                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `E2E_PROVIDER=fake`                    | Fake transcription and fake campaign-log generation.                    |
| `E2E_PROVIDER=mistral`                 | Real Voxtral and real Mistral Small 4, requiring explicit provider env. |
| `E2E_AUTH_MODE=fake_local`             | Cookie-based local personas for existing fast flow tests.               |
| `E2E_AUTH_MODE=better_auth`            | Real Better Auth; requires setup helpers that create sessions/users.    |
| `E2E_RUNTIME_MODE=fake_local`          | Default compatibility runtime for existing seeded flow tests.           |
| `E2E_RUNTIME_MODE=local_real_provider` | App plus worker against local Postgres/private storage.                 |

Default local E2E should stay no-paid-provider and no-private-fixture.

## Port Safety

Do not hard-code Playwright app or Postgres ports in new tests. Read `PLAYWRIGHT_BASE_URL` or use Playwright `baseURL`. Let the runner set ports.

## Cleanup

If setup fails midway, cleanup must still:

- stop child app/worker processes;
- run `docker compose --project-name <project> -f compose.local.yml down --volumes`;
- avoid logging secrets, raw audio, transcript text, campaign-log content, prompts, provider payloads, or private URLs.
