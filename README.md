# 🪄 MEMENTOS DND 🪄

## Development

Local development services use the `56000` port range to avoid common defaults:

- SvelteKit/Vite dev server: `56000`
- Cloudflare preview server: `56001`
- Wrangler inspector: `56002`

The dev and preview servers bind to `0.0.0.0` for local-network and Tailscale access. Development host validation and CORS are intentionally broad; production hosts and origins must be explicit.
