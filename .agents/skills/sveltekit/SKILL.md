---
name: sveltekit
description: Use when implementing or reviewing SvelteKit app structure, routes, layouts, page/server files, remote functions, form actions, server-only modules, hooks, adapters, validation, and type-safe client/server communication. Use official SvelteKit llms.txt docs for current details.
---

# SvelteKit

Use this skill for SvelteKit framework behavior. Pair with `svelte-5` for component state and `shadcn-svelte` for UI primitives.

## Official LLM Docs

- Svelte/SvelteKit docs index: `https://svelte.dev/llms.txt`
- SvelteKit package docs: `https://svelte.dev/docs/kit/llms.txt`
- Svelte CLI docs: `https://svelte.dev/docs/cli/llms.txt`

Prefer these over memory when setup, remote functions, server-only modules, adapters, or project structure details matter.

## App Structure Rules

- Use SvelteKit as the full-stack app framework.
- Keep routes, layouts, and pages focused on presentation and transport concerns.
- Keep `+page.svelte` files thin: compose product components, render route-level loading/error/denied states, and avoid growing repeated feature UI directly in route files.
- Do not place raw HTML with Tailwind utility classes directly in `+page.svelte` for reusable presentation. Extract loading, empty, denied, error, hero, form, card, and status markup into app-owned Svelte components under `$lib/components/**`.
- Route files may contain `<svelte:head>`, Svelte control flow, remote/query wiring, and component composition. Any non-trivial HTML structure or styling belongs in a presentation component.
- Keep server-only clients, environment secrets, database code, provider SDKs, and concrete adapters in server-only modules.
- Use `+server.ts` for public HTTP APIs and third-party webhooks.
- Use `+page.server.ts` when page-local server behavior is the best fit.

## Remote Function Rules

- Use remote functions for internal app interactions when they fit the flow:
  - `query` for reads;
  - `form` for progressively enhanced form mutations;
  - `command` for imperative mutations;
  - `prerender` for build-time/static reads.
- Treat remote functions as driver adapters: validate input, extract caller context, call core service APIs, and map results/errors.
- Do not put business rules, database access, or provider calls directly in remote functions for rich use cases.
- Remember that SvelteKit remote functions are documented as experimental; verify current opt-in/config before scaffolding.

## Hexagonal Boundary Rules

- UI calls remote functions, page/server adapters, or route handlers.
- Driver adapters call core service APIs.
- Core modules must not import SvelteKit, `$app/*`, request events, cookies, locals, redirects, server-only modules, database clients, provider SDKs, or UI code.
- Error-to-transport mapping belongs in adapters, not core.

## Validation

- Run typecheck, lint, tests, and build for framework changes.
- Add import-boundary checks when introducing module structure.
- Test remote functions as driver adapters: input validation, caller extraction, command/query construction, result mapping, typed error mapping, and server-wiring use of fake/local providers.
- Use integration tests for SvelteKit server adapters when behavior crosses framework boundaries, including `+page.server.ts`, `+server.ts`, hooks, and remote functions.
- Use Playwright E2E only for critical browser journeys, routing behavior, progressive enhancement, and security-sensitive access paths.
- Keep default validation free of real provider calls; WorkOS, Cloudflare, Mistral, PostHog, and similar services must be fake/local unless explicitly environment-gated.
- Fake/local framework validation supports default CI and independent User Story checks. When a Task or Milestone claims a real external capability, include an opt-in, environment-gated, cost-capped real-path validation plan or record the remaining release-readiness gap.
