# 🪄 MEMENTOS DND 🪄

## Development

Local development services use the `56000` port range to avoid common defaults:

- SvelteKit/Vite dev server: `56000`
- SvelteKit Node preview server and Playwright web server: `56001`
- Local container app host port: `56003`
- Cloudflare/Wrangler preview, when explicitly testing the future Cloudflare target: `56010`
- Wrangler inspector, when explicitly testing the future Cloudflare target: `56011`
- Local container Postgres host port: `56032`

The dev and preview servers bind to `0.0.0.0` for local-network and Tailscale access. Development host validation and CORS are intentionally broad; production hosts and origins must be explicit.

## Validation

- Behavior implementation should use TDD when applicable: failing test first, minimal passing implementation, refactor after green, then broader validation.
- `npm run validate` runs typecheck, lint, import-boundary checks, unit coverage, integration tests, and build.
- `npm run test:coverage` runs the unit test project with V8 coverage thresholds for framework-free context core modules.
