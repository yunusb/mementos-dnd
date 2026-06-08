---
name: shadcn-svelte
description: Use when implementing or reviewing shadcn-svelte components, Tailwind v4 styling, component installation, theming, app-owned UI primitives, Bits UI-backed controls, forms, dialogs, navigation, tables, empty states, or UI import-boundary rules in Svelte/SvelteKit apps. Use official shadcn-svelte llms.txt docs for current details.
---

# shadcn-svelte

Use this skill for shadcn-svelte UI primitives and Tailwind v4 styling. Pair with `svelte-5` for component state and `sveltekit` for routing/server behavior.

## Official LLM Docs

- shadcn-svelte docs index: `https://www.shadcn-svelte.com/llms.txt`
- The index links to Markdown docs pages for installation, components, theming, and CLI usage.

The checked site exposes `llms.txt`. A `llms-full.txt` endpoint was not available during verification, so use the indexed Markdown pages from `llms.txt`.

## Rules

- Treat shadcn-svelte as app-owned component source, not as a black-box component library.
- Keep generated UI primitives under `$lib/components/ui/**`.
- Import shadcn-svelte components only from pages, layouts, UI/presentation components, or app shell components.
- Never import shadcn-svelte components into domain/core modules, application services, persistence adapters, provider adapters, or server-only infrastructure.
- Prefer the shadcn-svelte CLI to add components so local code stays explicit and editable.
- Add only the components needed for the current task.
- If a component needs product-specific behavior, wrap it in a product component outside `$lib/components/ui/**`.

## Reuse and Primitive Selection

Before adding or changing Svelte UI:

1. Search existing product components and `$lib/components/ui/**` for a matching pattern.
2. Reuse an existing product component when the structure or behavior already exists.
3. Use shadcn-svelte primitives for standard UI patterns such as buttons, cards, alerts, badges, empty states, skeletons, spinners, inputs, labels, fields, dialogs, navigation, tables, and menus.
4. Create a product wrapper outside `$lib/components/ui/**` when a primitive needs product-specific state, copy, composition, or behavior.

Raw HTML elements with Tailwind classes are fine for local layout. Repeated hand-rolled cards, alerts, badges, form controls, loading states, empty states, or button-like links should be replaced with a shadcn primitive or an app-owned product component.

## Atomic-Inspired Layering

- Use shadcn-svelte primitives as the lowest UI layer under `$lib/components/ui/**`.
- Put app-owned reusable wrappers and shared presentation components outside `ui`, for example under `$lib/components/common/**` when they are generic.
- Put product/context-specific components under `$lib/components/<context>/**`.
- Keep route files as composition only. They may import shadcn-backed components, but should not hand-roll raw HTML plus Tailwind utility structures directly.
- Prefer this responsibility split over rigid `atoms/molecules/organisms` folder names unless the project has enough components to justify that taxonomy.

## Tailwind v4 Rules

- Prefer Tailwind v4 CSS-first configuration and shadcn-svelte defaults for new projects.
- Keep design tokens and theme variables centralized in the global CSS file created by the SvelteKit/shadcn setup.
- Use semantic tokens and component variants before repeating raw utility combinations.
- Avoid one-off color systems inside feature components.

## Accessibility and UX Rules

- Use native controls and accessible shadcn-svelte primitives first.
- Preserve keyboard navigation, focus states, labels, descriptions, and error messaging.
- Use buttons for actions and links for navigation.
- Validate responsive behavior for navigation, forms, dialogs, tables, empty states, and denied states.

## Validation

- Test product components and app-owned wrappers that compose shadcn-svelte primitives; do not add brittle tests for generated primitive internals.
- Add component or E2E checks for forms, dialogs, navigation, empty states, loading states, denied states, and responsive behavior when they carry product meaning.
- Include accessibility checks for keyboard navigation, focus management, labels, descriptions, and error states.
- Keep shadcn-svelte validation in the UI/presentation layer; no UI primitive imports should appear in core, application, persistence, provider, or server-only infrastructure tests.

## Review Checklist

- [ ] shadcn-svelte primitives live under `$lib/components/ui/**`.
- [ ] Product components wrap primitives outside the `ui` folder when behavior becomes domain-specific.
- [ ] Existing product components and UI primitives were checked before adding new markup.
- [ ] Repeated Tailwind structures were extracted, reused, or replaced with suitable shadcn primitives.
- [ ] Button-like links, form controls, cards, alerts, badges, loading states, and empty states use existing primitives/components unless there is a clear reason not to.
- [ ] Route files compose shadcn-backed or product components instead of containing raw HTML with Tailwind classes for reusable presentation.
- [ ] No shadcn-svelte import leaks into core, application, persistence, provider, or server-only infrastructure.
- [ ] Tailwind v4 tokens are centralized and reusable.
- [ ] UI states remain accessible and responsive.
- [ ] Tests cover app-owned product behavior rather than shadcn-svelte primitive internals.
