# 🪄 MEMENTOS DND 🪄

## Development

Use one of two stack lanes. Each lane has a fake-provider mode and a Mistral-provider mode.

| Command                   | Lane        | Provider mode                                       | Use when                                                           |
| ------------------------- | ----------- | --------------------------------------------------- | ------------------------------------------------------------------ |
| `npm run dev:fake`        | Local dev   | Fake transcription and fake campaign-log generation | Daily app/worker work with hot reload and no provider cost         |
| `npm run dev:mistral`     | Local dev   | Real Voxtral plus real Mistral Small 4              | Debugging the full local Mistral path with hot reload              |
| `npm run compose:fake`    | Local build | Fake transcription and fake campaign-log generation | Checking the built Docker/OCI app and worker without provider cost |
| `npm run compose:mistral` | Local build | Real Voxtral plus real Mistral Small 4              | Checking the built Docker/OCI app and worker against Mistral gates |

Local dev mode starts Docker Postgres, runs the SvelteKit app on host Node/Vite, and runs the Session Processing worker from the host build with watch mode. Local build mode runs app, worker, and Postgres through Docker Compose.

`provider=mistral` requires `MISTRAL_API_KEY` and uses explicit cost caps. It means both real STT/diarization and real campaign-log generation. Use `npm run stack:down` to stop the Compose lane.

When the built Compose stack is opened through Tailscale or another LAN hostname, start it with that browser-facing origin:

```sh
npm run compose:fake -- --public-url="http://$(tailscale ip -4):56003"
```

`MEMENTOS_PUBLIC_URL` provides the same setting through the environment. If the Tailscale CLI is unavailable, replace the command substitution with the device's Tailscale IPv4 address. The public URL aligns SvelteKit's canonical `ORIGIN` with Better Auth; use that same URL from desktop and mobile for write actions. A different origin such as `http://localhost:56003` can still load the page, but its POST mutations are intentionally rejected by SvelteKit's cross-site protection.

The current local storage implementation is private filesystem storage behind the object-storage SPI. There is no MinIO/S3-compatible local adapter wired into the executable stack yet.

Local services use the `56000` port range to avoid common defaults:

- SvelteKit/Vite dev server: `56000`
- SvelteKit Node preview server and Playwright web server: `56001`
- Local container app host port: `56003`
- Local container Postgres host port: `56032`

The dev and preview servers bind to `0.0.0.0` for local-network and Tailscale access. Development host validation and CORS are intentionally broad; built production hosts and origins must be explicit through `--public-url` or `MEMENTOS_PUBLIC_URL`.

## Validation

- Behavior implementation should use TDD when applicable: failing test first, minimal passing implementation, refactor after green, then broader validation.
- `npm run test:e2e:local` allocates local app/Postgres ports per run, starts the local E2E runtime, and runs feature-flow Playwright specs under `e2e/tests/`.
- `npm run validate` runs typecheck, lint, import-boundary checks, unit coverage, integration tests, and build.
- `npm run test:coverage` runs the unit test project with V8 coverage thresholds for framework-free context core modules.
