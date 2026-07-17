# US020-T003 Local Container Runtime

## Status

This is the first local Docker/OCI runtime target for US-020. It is fake/default by default and is meant to prove the app, Session Processing worker shape, Postgres container, private storage adapter, and worker-owned `ffmpeg` without real provider secrets or the real-session fixture.

## Runtime Shape

- `app`: SvelteKit Node adapter build from the existing app code. Cloudflare/Wrangler adapter plumbing is intentionally absent from the current executable repo and will be added only by a later deployment-target task if Cloudflare is selected.
- `worker`: same image family as the app plus `ffmpeg` and `tini`. In fake/default mode, it validates `ffmpeg`, logs sanitized runtime selections, and idles. Session Processing queue contracts, Drizzle/PGlite persistence, enqueue start port, and worker orchestration now live in server modules; later real-provider/runtime Tasks must connect the standalone worker process to the real provider adapters and database runtime before real-session release-readiness is claimed.
- `postgres`: local `postgres:17-alpine` container with a durable named volume.
- `private-storage`: Docker named volume mounted at `/var/lib/mementos/private-storage`, used by `CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local`.

## Commands

```sh
npm run build:local-container
npm run container:local:config
npm run container:local:build
npm run container:local:ffmpeg
docker compose -f compose.local.yml up app worker postgres
```

The default container app URL is `http://localhost:56003`. For Tailscale or LAN access, set the canonical browser origin when starting the stack:

```sh
npm run compose:fake -- --public-url="http://$(tailscale ip -4):56003"
```

Setting `MEMENTOS_PUBLIC_URL` to the same origin before `npm run compose:fake` is equivalent. If the Tailscale CLI is unavailable, use the device's Tailscale IPv4 address explicitly. The selected public URL configures both SvelteKit's `ORIGIN` and Better Auth's base/trusted origin. Use that same URL from every browser that performs write actions; SvelteKit rejects remote-command POSTs sent from a different origin by design.

Stop the runtime with:

```sh
docker compose -f compose.local.yml down
```

Remove local Postgres and private-storage volumes only when their contents are disposable:

```sh
docker compose -f compose.local.yml down -v
```

## Local Port Allocation

Use the `56000` localhost range for project-owned local processes:

- `56000`: Vite dev server (`npm run dev`) and the app's internal container port.
- `56001`: SvelteKit Node preview used by `npm run preview` and Playwright.
- `56003`: local container app host port (`MEMENTOS_APP_PORT` override).
- `56032`: local Postgres host port (`MEMENTOS_POSTGRES_PORT` override); the container still listens on Postgres' internal `5432`.

If a port must be overridden locally, prefer another unused port in the `56000` range to avoid clashing with common service defaults.

## Secret And Fixture Handling

The `npm run compose:fake` wrapper starts the built local runtime with:

- `APP_TARGET_MODE=local_real_provider`
- real Better Auth backed by the Compose Postgres database
- `SESSION_PROCESSING_QUEUE_ADAPTER=postgres`
- fake Voxtral and campaign-log generation adapters, so no Mistral provider cost is incurred
- `CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local`
- `BODY_SIZE_LIMIT=Infinity`
- `US020_CONTENT_LOGGING_DISABLED=true`

The wrapper supplies a developer-local Better Auth secret when none is configured. `npm run compose:mistral` additionally requires `MISTRAL_API_KEY` and enables the explicitly capped Mistral provider path. Neither lane enables Cloudflare, Hetzner, or an S3-compatible storage adapter. Do not put real secrets, raw audio, transcripts, generated campaign logs, or downloaded fixture files in this repository. Local runtime state and sensitive fixture material belong under ignored local paths or Docker volumes, never in committed files.

## Local Storage Adapter

The private local storage adapter implements the Campaign Record multipart object-storage SPI. It stores pending multipart state under the configured private root and retained raw-audio objects under `private/raw-audio/...`. It returns opaque upload tokens and retained object metadata only; it does not expose stable unauthenticated URLs.

## Current Limits

- The fake-provider lane runs the same Postgres-backed queue and worker path but substitutes fake transcription and campaign-log generation adapters. It proves runtime integration without provider quality or cost evidence.
- Real Mistral/Voxtral processing and the private real-session fixture remain opt-in, cost-capped validation paths; the default Compose lane does not call them.
- The Postgres container uses trusted local-network authentication because this Compose target is a developer-only local runtime, not a production deployment.
