# ADR-022: Adopt Paraglide JS for French and English Interface Localization

**Status:** accepted
**Date:** 2026-07-18
**Related Milestone/User Stories:** M002; US-028
**Affected Contexts:** SvelteKit presentation and driver-adapter boundary across Campaign Record, Membership and Access, and Session Processing; no core ownership change

## Context

M002 adds complete French and English app-interface support. The current SvelteKit application contains English app-owned copy while the product is French-first for session content. Interface locale and private campaign-content language must remain separate: switching the UI cannot translate, mutate, or reinterpret transcripts, campaign logs, publication snapshots, audio metadata, or provider inputs.

The solution must work with Svelte 5, SvelteKit SSR, Vite 8, the Node container target, Better Auth request handling, remote functions, Tailwind/shadcn presentation, mobile/desktop product-surface evidence, and future cloud portability. Existing private campaign URLs and Better Auth origins must remain stable. Locale state must be request-isolated so concurrent SSR requests cannot leak one person's locale into another response.

## Decision

- Use `@inlang/paraglide-js` as the compiler/runtime foundation. Track French and English source messages in the repository and generate type-safe, tree-shakable message functions during development/build. Generated output is not hand-edited.
- Use French (`fr`) as `baseLocale` and English (`en`) as the second M002 locale.
- Resolve locale in this order: explicit Paraglide locale cookie, supported browser/HTTP preferred language, then the French base locale. The language control persists an explicit choice in the server-visible cookie so SSR and hydration agree on later visits.
- Do not add locale prefixes or translated route paths in M002. Campaign, session, auth, API, remote-function, and Tailscale URLs keep their current shapes. Public localized/SEO routing may be reconsidered only if a later public surface needs it.
- Use Paraglide's SvelteKit middleware as the outer request-local locale boundary. Compose existing Better Auth request population inside it, and transform the root HTML `lang` and `dir` values from the resolved locale.
- Do not enable experimental per-locale builds in M002. Two locales do not justify the extra Vite/SvelteKit restrictions, reload coupling, and experimental release risk.
- App-owned presentation copy, accessible names, metadata, validation/error mapping, dates, times, durations, and numbers use the active UI locale. Core/domain/application contracts continue to expose language-neutral data and typed codes/results rather than translated strings.
- User-authored and generated campaign materials pass through unchanged. Existing transcript/campaign-log language values remain content facts and never derive from UI locale.
- A locale switch must not silently discard unsaved draft/correction work. The presentation layer changes in place when safe or uses a deliberate confirmation before any required reload.
- Locale preference is not stored in Postgres for M002. Cross-device account preference, automated campaign-content translation, translator/TMS workflows, locale-specific AI prompts, right-to-left locales, and locales beyond `fr`/`en` are out of scope.

## Alternatives Considered

- Locale-prefixed URLs with URL-first resolution: strong for public SEO and shareable public language variants, but adds route/reroute complexity to a private authenticated application, risks breaking established campaign/auth/Tailscale URLs, and provides little current product value.
- Persisted locale on the authenticated person record through a custom database strategy: provides cross-device preference but adds identity/persistence coupling, migrations, unauthenticated fallback complexity, and another read on request setup before M002 needs it.
- Runtime-only Svelte stores or handwritten dictionaries: initially simple, but weaker for SSR request isolation, type-safe message parameters, catalog validation, HTML language metadata, and systematic migration of the existing interface.
- Another runtime i18n library: viable, but the user selected Paraglide JS and its compiler/SvelteKit integration fits the accepted Vite/SvelteKit stack with less custom framework glue.

## Rationale

Cookie-first resolution provides explicit user control and server/client consistency without changing private URLs. Browser-language detection gives a useful first visit, while French fallback preserves the product's accepted French-first posture. Paraglide keeps localization in the presentation/runtime boundary, supplies generated typed messages, and uses request-local middleware appropriate for SSR. Avoiding experimental per-locale builds and database persistence keeps the first implementation reversible and bounded.

The official SvelteKit integration documents the Vite plugin, middleware, HTML `lang`/`dir` transformation, request-local locale handling, and generated message functions: [Paraglide JS — SvelteKit](https://paraglidejs.com/sveltekit). The strategy documentation defines ordered cookie, preferred-language, URL, and base-locale resolution and warns about server/client mismatch when SSR cannot see a persisted preference: [Paraglide JS — Strategy](https://paraglidejs.com/strategy).

## Consequences

### Positive

- French and English UI copy becomes typed, centrally validated, and consistent across SSR and the browser.
- Existing authenticated/private URLs, Better Auth origin handling, and campaign links remain stable.
- UI locale remains cleanly separated from sensitive campaign content and processing language.
- Future locales can extend catalogs and formatting without adding domain fields or changing bounded-context contracts.

### Negative / Risks

- Migrating all existing app-owned strings is broad and must be sequenced to avoid half-translated screens.
- Middleware composition and SSR request isolation need focused integration/concurrency validation.
- Cookie-only persistence does not synchronize preference across browsers/devices.
- French and English rendered evidence roughly doubles the language dimension; evidence planning must use representative matrices without dropping critical states.
- Any third-party primitive or Better Auth copy not owned by the app needs an explicit localization boundary or documented exception.

## Reversibility

The source catalogs are implementation-owned and can be migrated to another compiler/runtime if needed. Domain data and URLs remain locale-neutral, so replacing Paraglide or adding a later database/URL strategy does not require rewriting campaign records. A later public/SEO milestone may add localized routes through a new decision without invalidating the M002 cookie preference.

## Validation

Task breakdown and implementation must prove:

- Paraglide compiler/build integration with complete valid `fr` and `en` catalogs and generated type-safe message functions;
- explicit cookie preference, first-visit supported-browser detection, French fallback, reload/revisit persistence, and stable unprefixed routes;
- correct `html[lang]`/`dir`, localized accessible names and metadata, and locale-aware date/time/duration/number formatting;
- SSR request isolation under concurrent French and English requests with no locale bleed;
- app-owned hardcoded presentation-copy migration and a guardrail against regressions, while user-authored/generated content remains untouched;
- deliberate language switching during unsaved editing and conflict/recovery states;
- component and Playwright coverage for representative empty, loading, validation, denied, unavailable, success, processing, allowance, operator, review, and publication states in both locales;
- sanitized light/dark desktop/mobile evidence and a final product-surface review against `docs/DESIGN.md` and the localization story design;
- unchanged campaign access/privacy behavior and no private content in catalogs, logs, screenshots, or public URLs.
