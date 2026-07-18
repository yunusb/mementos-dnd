# US028-T004 Product-Surface Review

## Scope

`US028-T004` localizes every existing M001 campaign/session presentation family: campaign and session ledgers, vocabulary hints, audio upload, processing/retry, Overview, Chronicle review/edit/publication/correction, transcript Evidence, official-version History, deletion, and unavailable route states.

The task does not translate campaign names, transcript text, campaign-log prose, raw-audio metadata values, provider facts, or audit identifiers. Active-editor locale-switch decisions remain owned by `US028-T005`; M002 allowance/operator surfaces and the final dual-locale acceptance matrix remain downstream work.

## Primary User Flow Evidence

An invited table member opened the persisted-shape fake-local session workspace in English, changed the interface to French, reviewed the official Chronicle and transcript Evidence, returned to English, inspected History in dark mode, and finished on Overview in light mode. The browser retained the private campaign/session route, identity, stored campaign title, official Chronicle prose, transcript speakers, and transcript excerpts while changing only app-owned chrome and locale formatting.

No campaign, session, transcript, publication, processing, or private-storage record was written by the locale changes. The browser flow asserted enabled language/theme controls, root document language, stable route context, no horizontal overflow, and absence of raw-audio/storage/provider-secret leakage.

## Rendered Evidence

| Locale / viewport / theme | Surface   | Artifact                                                              |
| ------------------------- | --------- | --------------------------------------------------------------------- |
| French, 1280×900, light   | Chronicle | [desktop French Chronicle](US028-T004-desktop-fr-light-chronicle.png) |
| French, 390×844, light    | Evidence  | [mobile French Evidence](US028-T004-mobile-fr-light-evidence.png)     |
| English, 390×844, dark    | History   | [mobile English History](US028-T004-mobile-en-dark-history.png)       |
| English, 1280×900, light  | Overview  | [desktop English Overview](US028-T004-desktop-en-light-overview.png)  |

Screenshot capture disables transition animations so each artifact records the terminal theme state rather than an intermediate color interpolation. The evidence uses sanitized seeded material.

## Validation Evidence

- Compatible French/English catalogs: 689 messages; invalid, missing, empty, or incompatible entries remain executable failures.
- UI copy boundary: zero migration-owned baseline and zero hardcoded app-owned messages under the strict completion mode.
- Copy-guard regression suite: 6 passing tests, including visible text, accessible string properties, technical-code exclusions, baseline no-growth, and zero-debt enforcement.
- Dual-locale component matrix: French transcript chrome and locale formatting plus English official Chronicle chrome render around unchanged private/generated content.
- Focused session component matrix: 90 passing tests across Chronicle draft, transcript Evidence, processing status, workspace orchestration, and the localization boundary.
- Isolated Playwright production-stack flow: 1 passing member journey across both locales, all four session modes, both themes, desktop/mobile viewports, privacy assertions, and durable rendered artifacts.
- `npm run check`: zero diagnostics.
- `npm run lint`: passed, including formatting, ESLint, zero UI-style findings, zero copy baseline, and catalog compatibility.
- `npm run check:boundaries`: no dependency violations across 1,668 modules and 2,308 dependencies.
- `npm run build`: passed. Existing optional OpenTelemetry and third-party circular-dependency warnings are unchanged.

## Review Verdict

Reviewed against `docs/DESIGN.md`, `docs/work/M002-US-028/DESIGN.md`, the implementation/product-surface rubrics, and the four terminal browser artifacts.

- The campaign/session running head, one-mode-at-a-time navigation, ruled ledgers, Chronicle folio, numbered `01–09` spine, and Evidence/History supporting hierarchy remain intact.
- French headings and actions wrap without truncating essential controls, collapsing the numeric gutter, turning ledger rows into cards, or creating horizontal overflow.
- Light/dark semantic roles retain readable terminal contrast. Status meaning continues to use text and structure rather than color alone.
- Visible labels, accessible names, validation, confirmations, status guidance, dates, times, counts, and durations use the selected locale.
- Campaign names, Chronicle prose, transcript speakers/text, raw-audio facts, and version facts remain original stored/generated values inside localized chrome.
- The language control remains compact, flag-free, secondary to the current campaign/session work, and enabled in every captured terminal state.

Verdict: **Pass for US028-T004**. No unresolved Critical, High, or Medium finding. `US028-T005`, the dependent M002 UI Tasks, and `US028-T006` still block the complete French/English product claim.
