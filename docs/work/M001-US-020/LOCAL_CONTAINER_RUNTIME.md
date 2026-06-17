# US020-T003 Local Container Runtime

## Status

This is the first local Docker/OCI runtime target for US-020. It is fake/default by default and is meant to prove the app, Session Processing worker shape, Postgres container, private storage adapter, and worker-owned `ffmpeg` without real provider secrets or the real-session fixture.

## Runtime Shape

- `app`: SvelteKit Node adapter build from the existing app code. Cloudflare remains the default build adapter unless `SVELTEKIT_ADAPTER=node` is set by the local container build.
- `worker`: same image family as the app plus `ffmpeg` and `tini`. For `US020-T003`, it validates `ffmpeg`, logs sanitized runtime selections, and idles. Durable Postgres queue polling is intentionally deferred to `US020-T004`.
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

Stop the runtime with:

```sh
docker compose -f compose.local.yml down
```

Remove local Postgres and private-storage volumes only when their contents are disposable:

```sh
docker compose -f compose.local.yml down -v
```

## Secret And Fixture Handling

The compose file does not require Better Auth, Mistral, Voxtral, Cloudflare, Hetzner, or S3-compatible secrets. It starts in:

- `APP_TARGET_MODE=fake_local`
- `SESSION_PROCESSING_QUEUE_ADAPTER=fake_local`
- `CAMPAIGN_RECORD_OBJECT_STORAGE_ADAPTER=private_local`
- `US020_CONTENT_LOGGING_DISABLED=true`

Real-provider execution remains blocked until later US-020 tasks enable the real gates, provider adapters, cost caps, and explicit fixture handling. Do not put real secrets, raw audio, transcripts, generated campaign logs, or downloaded fixture files in this repository. Local runtime state and sensitive fixture material belong under ignored local paths or Docker volumes, never in committed files.

## Local Storage Adapter

The private local storage adapter implements the Campaign Record multipart object-storage SPI. It stores pending multipart state under the configured private root and retained raw-audio objects under `private/raw-audio/...`. It returns opaque upload tokens and retained object metadata only; it does not expose stable unauthenticated URLs.

## Current Limits

- The worker proves process ownership and `ffmpeg` availability only. Queue claim/retry/idempotency behavior is `US020-T004`.
- Real Mistral/Voxtral processing, Better Auth connector validation, chunking, and the real-session fixture run remain later gated tasks.
- The Postgres container uses trusted local-network authentication because this compose target is a developer-only fake/default runtime, not a production deployment.
