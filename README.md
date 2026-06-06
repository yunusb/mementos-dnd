# 🪄 MEMENTOS DND 🪄

## Development

Local development services use the `56000` port range to avoid common defaults:

- SvelteKit/Vite dev server: `56000`
- Cloudflare preview server: `56001`
- Wrangler inspector: `56002`

The dev and preview servers bind to `0.0.0.0` for local-network and Tailscale access. Development host validation and CORS are intentionally broad; production hosts and origins must be explicit.

## Validation

- Behavior implementation should use TDD when applicable: failing test first, minimal passing implementation, refactor after green, then broader validation.
- `npm run validate` runs typecheck, lint, import-boundary checks, unit coverage, integration tests, and build.
- `npm run test:coverage` runs the unit test project with V8 coverage thresholds for framework-free context core modules.
