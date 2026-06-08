---
name: svelte-5
description: Use when implementing or reviewing Svelte 5 component code, runes, component state, props, derived values, effects, snippets, event handling, TypeScript in .svelte files, accessibility warnings, or migration away from legacy Svelte APIs. Use official Svelte llms.txt docs for current details.
---

# Svelte 5

Use this skill for Svelte component behavior. Pair with `sveltekit` for routing/server behavior and `shadcn-svelte` for UI primitives.

## Official LLM Docs

- Svelte docs index: `https://svelte.dev/llms.txt`
- Svelte package docs: `https://svelte.dev/docs/svelte/llms.txt`

Prefer these over memory when syntax, warnings, runes behavior, or migration details matter.

## Rules

- Use Svelte 5 runes for new component state: `$state`, `$derived`, `$effect`, `$props`, and `$bindable` where appropriate.
- Use `$derived` for computed values. Do not use `$effect` for ordinary derivation.
- Keep `$effect` for browser-side effects, subscriptions, imperative integrations, and cleanup.
- Keep component state local unless it must be shared.
- Use TypeScript in Svelte components and helper modules.
- Do not put business state transitions in components. UI may show affordances, but core/application code must enforce rules.
- Avoid legacy APIs for new code unless maintaining existing legacy files.

## Component Boundaries

- Components should receive UI-safe data, not database rows, provider payloads, or domain aggregates.
- Map server/core results into presentation-friendly shapes at adapter or presentation boundaries.
- Do not import server-only modules, database clients, provider SDKs, or domain infrastructure into `.svelte` files.
- Keep sensitive campaign content out of client logs and URLs.

## Svelte File Structure

Before creating or materially expanding a `.svelte` file:

1. Check nearby route and component files for an existing product component or structure to reuse.
2. Keep route/page components focused on composition, query state, and route-level unavailable/loading states.
3. Move repeated or behavior-heavy UI into typed product components.
4. Use raw `<div>` and Tailwind classes for layout, not for repeated semantic patterns that should be components.
5. Keep product behavior enforceable outside the component; the UI may present state and affordances, but domain/application code owns rules.

## Route vs Component Markup

- Treat SvelteKit route files as composition adapters, even though they are `.svelte` files.
- Raw HTML plus Tailwind utilities should live in generated shadcn primitives or app-owned presentation components under `$lib/components/**`, not directly in `+page.svelte`.
- Use a lightweight Atomic Design style of layering:
  - shadcn primitives under `$lib/components/ui/**`;
  - generic app components under `$lib/components/common/**` or another shared component folder when they are not domain-specific;
  - context/product components under `$lib/components/<context>/**`;
  - route files compose those components and wire route state.
- Do not introduce `atoms`, `molecules`, or `organisms` folders unless the project already uses them or the component catalog grows enough to justify the taxonomy.

## Review Checklist

- [ ] New state uses Svelte 5 runes correctly.
- [ ] `$effect` is not used where `$derived` or direct event handling would be clearer.
- [ ] Component props are explicit and typed.
- [ ] Existing components/patterns were checked before adding new local markup.
- [ ] Repeated UI structures were extracted or routed through product/shadcn components.
- [ ] Route pages stay thin and product components own non-trivial presentation behavior.
- [ ] Route files do not contain raw HTML with Tailwind classes for reusable presentation.
- [ ] Business rules remain outside UI components.
- [ ] Accessibility warnings from Svelte/SvelteKit checks are handled or intentionally justified.

## Validation

- Add component tests when component behavior, state transitions, conditional rendering, or accessibility states are non-trivial.
- Prefer testing app-owned presentation components and user-visible states over implementation details of generated UI primitives.
- Use E2E coverage for full browser journeys only when route, auth, navigation, or security behavior matters.
- Treat Svelte accessibility warnings as validation failures unless there is an explicit, documented reason.
