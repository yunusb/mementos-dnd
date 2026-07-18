# US028-T003 Product-Surface Review

## Scope

`US028-T003` adds the shared `Français` / `English` control and localizes the shared shell, home/start guidance, authentication orientation, campaign archive/ledger, generic route states, validation, theme labels, and document title. It also exposes the guardable locale-switch request used by `US028-T005`.

The task intentionally does not claim the session workspace, active-editor confirmation, M002 allowance/operator surfaces, or the final dual-locale release matrix. Those remain owned by `US028-T004` through `US028-T006` and the dependent M002 UI Tasks.

## Primary User Flow Evidence

An authenticated fake-local member opened `/?view=archive&session=preserved` in English, changed the theme and interface language, remained on the identical pathname/query, reloaded in French, and retained the explicit locale cookie and theme. The same flow returned to English on mobile. A separate unauthenticated context changed locale without receiving seeded campaign material or private runtime identifiers.

Durable side effect: `PARAGLIDE_LOCALE=fr|en` only. Theme persistence remains in its existing local-storage key; campaign records were not mutated.

## Rendered Evidence

| Locale / viewport / theme | Artifact                                                                |
| ------------------------- | ----------------------------------------------------------------------- |
| English, 1280×900, light  | [desktop English light](US028-T003-desktop-en-light-app-foundation.png) |
| French, 1280×900, dark    | [desktop French dark](US028-T003-desktop-fr-dark-app-foundation.png)    |
| French, 390×844, light    | [mobile French light](US028-T003-mobile-fr-light-app-foundation.png)    |
| English, 390×844, dark    | [mobile English dark](US028-T003-mobile-en-dark-app-foundation.png)     |

Each capture asserts enabled controls and no horizontal overflow after theme transitions settle. The fixtures are sanitized first-run states with no private campaign content.

## Validation Evidence

- Red/green unit and component coverage: missing locale-switch/control modules failed first; guarded cancellation then exposed and closed focus-restoration behavior.
- `locale-switch.spec.ts`: 3 passing tests for accepted, rejected, and unregistered guards.
- `language-control.svelte.spec.ts`: 3 passing browser-component tests for self-named options, selected value, guarded request, rejected-value restoration, and focus return.
- Existing `BetterAuthPanel` and `CampaignStart` component regression suite: 7 passing tests.
- Focused Playwright production-stack flow: 2 passing tests over the real SvelteKit SSR/browser cookie path, stable pathname/query, reload persistence, theme persistence, privacy, and responsive evidence.
- `npm run check`: passed with zero diagnostics.
- `npm run lint`: passed, including zero UI-style debt, compatible 74-message catalogs, and the reduced 694-message migration baseline.
- `npm run check:boundaries`: passed with zero dependency violations.
- `npm run build`: passed.

## Review Verdict

Reviewed against `docs/DESIGN.md`, `docs/work/M002-US-028/DESIGN.md`, the implementation rubric, and the four rendered artifacts.

- Information hierarchy and one-primary-action emphasis remain intact.
- The language selector is compact, secondary, flag-free, keyboard/touch native, and colocated with theme controls on desktop and mobile.
- French copy wraps without truncating essential actions or creating horizontal overflow.
- Editorial Ledger typography, hairlines, semantic colors, flat composition, and light/dark behavior remain consistent.
- Visible and accessible control names use the active locale; rejected guarded changes restore the original value and focus.
- No private/generated content is translated, stored, or exposed by this task.

Verdict: **Pass for US028-T003**. No unresolved Critical, High, or Medium finding. The broad session/M002 localization and final product-surface readiness claims remain blocked on `US028-T004` through `US028-T006`.
