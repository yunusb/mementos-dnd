# US028-T006 Final Runtime And Product-Surface Review

## Scope And Verdict

`US028-T006` aggregates the complete French/English interface proof across the request-local SvelteKit/Paraglide runtime, explicit locale cookie, Better Auth, PostgreSQL, member and operator workflows, access boundaries, editor safety, and the accepted Editorial Ledger product surface.

**Pass for US-028.** No unresolved Critical or High runtime, localization, accessibility, privacy, or product-surface finding remains. No Medium finding remains. The French/English interface is complete for the accepted local M002 target. No paid provider ran; fake providers are sufficient for locale correctness, while US-027 independently owns paid-provider accounting.

## Primary User Flow

- **Actors:** first-time visitor, invited table member, global Admin / Operator, non-member, and unauthenticated caller.
- **Start state:** no explicit locale cookie; French, English, unsupported, or absent browser preference; an isolated Node app with Better Auth, PostgreSQL 17, private local storage, and fake processing providers.
- **Actions:** receive a request-local SSR locale; explicitly switch and persist language without changing the private URL/query; create a campaign and session through Better Auth; switch and reload the session; preserve private names and domain records; exercise safe dirty-editor choices; inspect and act on Processing Safety; and request the same private session as denied identities.
- **Promised terminal product state:** app-owned copy, metadata, accessible names, formatting, state language, and controls consistently use the chosen supported locale across desktop/mobile and light/dark modes. Private/generated content remains unchanged, ordinary domain side effects remain valid, and denied identities receive localized generic guidance without private material.
- **Durable side effects:** only the explicit Paraglide locale cookie and ordinary campaign/session/operator actions persist. A locale switch creates no upload, transcript, campaign-log, publication, allowance, or campaign-membership mutation.

## Acceptance-Criteria Trace

| Criterion                                        | Terminal evidence                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1 — first-visit resolution and French fallback | The focused Better Auth runtime returns French for French, unsupported, and absent `Accept-Language`, and English for English. Raw responses assert `html[lang]`, `dir=ltr`, and locale-specific SSR loading copy.                                                                                                         |
| AC2 — explicit persistence and stable context    | Browser selection writes the explicit locale cookie, preserves `/?view=archive&locale-proof=preserved`, theme, and identity state, then survives reload. The real-auth session switch preserves the same UUID route and Overview mode.                                                                                     |
| AC3 — complete app-owned copy                    | Both 867-message catalogs compile compatibly; zero app-owned hardcoded presentation copy remains. The full fake browser suite exercises archive, session, upload, processing, retry, review, publication, correction, deletion, and denied states; the Better Auth operator path exercises Processing Safety.              |
| AC4 — unchanged private/generated values         | English sanitized campaign/session and Chronicle/transcript content remains unchanged inside French chrome. The member test compares the PostgreSQL campaign/session/membership/upload/transcript/campaign-log projection before and after switch/reload and finds it identical.                                           |
| AC5 — localized formatting                       | Formatter tests preserve underlying timestamps, seconds, counts, and minor monetary units while producing French/English output. Reviewed History, processing, allowance, and operator artifacts show locale-specific dates, durations, counts, and currency.                                                              |
| AC6 — unsaved editor safety                      | Fresh Chronicle/correction Playwright journeys pass keep-editing, save-and-continue, and deliberate discard in English/French desktop/mobile states; saved text survives reload and discarded text does not replace the saved record.                                                                                      |
| AC7 — concurrent SSR isolation                   | Twelve alternating concurrent raw French/English requests each return only their own `html[lang]` and localized SSR copy. The request-local integration regression also keeps delayed concurrent contexts isolated.                                                                                                        |
| AC8 — unchanged access/privacy                   | Fresh Better Auth member, non-member, unauthenticated, operator, and non-operator journeys preserve campaign isolation. Denied surfaces conceal sanitized private names/content and all runtime/storage/provider secrets. Operator authority creates no campaign membership and self-revocation removes facts immediately. |
| AC9 — source/build contract                      | Catalog compatibility, missing/invalid-message tests, zero-copy debt, typecheck, lint, boundaries, application/worker builds, and CDLC validation pass. Raw keys and empty app labels are build-time failures rather than release UI.                                                                                      |
| AC10 — balanced rendered evidence                | The matrix below covers shared shell/language control, authentication/archive, all four session modes, dirty-editor choices, denial/unavailable, upload/allowance recovery, and Processing Safety in both locales, both themes, and desktop/mobile. Final visual review has no Critical or High finding.                   |

## Fresh T006 Runtime Evidence

- [French light desktop — first Better Auth visit](US028-T006-desktop-fr-light-first-visit.png)
- [English dark mobile — explicit persisted choice](US028-T006-mobile-en-dark-explicit-choice.png)
- [French dark desktop — Better Auth member session](US028-T006-desktop-fr-dark-better-auth-session.png)
- [French light mobile — Better Auth non-member denial](US028-T006-mobile-fr-light-better-auth-denial.png)

The first focused production-build flow passed two tests in 14.7 seconds. It includes four first-visit preference branches, twelve concurrent SSR responses, cookie/query/theme persistence, normal UI creation of a PostgreSQL campaign/session, unchanged domain projection after locale switch/reload, and French/English denied-access privacy.

The fresh Better Auth Processing Safety journey passed in 16.7 seconds. It proves the normal operator grant/override/ceiling/audit path, English/French switching, campaign isolation, non-operator denial, self-revocation, and reload denial. Its five previously reviewed artifacts remained byte-for-byte unchanged because evidence writing is opt-in.

## Balanced Product-Surface Matrix

The US-028 folder retains the four fresh artifacts above plus the eleven reviewed constituent artifacts below:

- Shared authenticated archive: [English light desktop](US028-T003-desktop-en-light-app-foundation.png), [French dark desktop](US028-T003-desktop-fr-dark-app-foundation.png), [English dark mobile](US028-T003-mobile-en-dark-app-foundation.png), and [French light mobile](US028-T003-mobile-fr-light-app-foundation.png).
- Session modes: [English light Overview](US028-T004-desktop-en-light-overview.png), [French light Chronicle](US028-T004-desktop-fr-light-chronicle.png), [French light mobile Evidence](US028-T004-mobile-fr-light-evidence.png), and [English dark mobile History](US028-T004-mobile-en-dark-history.png).
- Dirty-editor decisions: [English light desktop keep/edit/save/discard](US028-T005-desktop-en-light-keep-editing.png), [English dark mobile save-before-switch](US028-T005-mobile-en-dark-save-before-switch.png), and [French dark mobile deliberate discard](US028-T005-mobile-fr-dark-discard-before-switch.png).

The final matrix reuses accepted owning-story evidence instead of duplicating binaries:

- Upload availability and unavailable/denied states: [French dark known insufficiency](../../M002-US-023/evidence/US023-T003-mobile-fr-dark-known-insufficient.png), [French dark dependency unavailable](../../M002-US-023/evidence/US023-T003-mobile-fr-dark-availability-unavailable.png), and [English light direct-link denial](../../M002-US-023/evidence/US023-T003-mobile-en-light-direct-link-denied.png).
- Retained-audio allowance recovery and terminal Chronicle: [French dark mobile renewed](../../M002-US-024/evidence/US024-T006-mobile-fr-dark-renewed.png), [English light desktop retained/waiting](../../M002-US-024/evidence/US024-T006-desktop-en-light-retained-waiting.png), and [French dark desktop ready Chronicle](../../M002-US-024/evidence/US024-T006-desktop-fr-dark-ready-for-review.png).
- Processing Safety: [English light near-ceiling ledger](../../M002-US-025/evidence/US025-T005-desktop-en-light-near-ceiling.png), [French dark mobile override validation](../../M002-US-025/evidence/US025-T005-mobile-fr-dark-override-validation.png), [French dark hard-ceiling denial](../../M002-US-025/evidence/US025-T005-mobile-fr-dark-hard-ceiling-denial.png), [English light non-operator denial](../../M002-US-025/evidence/US025-T005-mobile-en-light-non-operator-denial.png), and [English light self-revocation](../../M002-US-025/evidence/US025-T005-desktop-en-light-self-revoked.png).

## Product-Surface Review

All 15 US-028 artifacts and the representative owning-story artifacts above were inspected against [global Design](../../../DESIGN.md) and [US-028 Design](../DESIGN.md).

- The compact language control stays beside identity/theme actions, uses language names rather than flags, and remains secondary to current work. Desktop and mobile use the same single control.
- Archive/authentication, session, denial, allowance, and operator screens use cool flat chrome, hairline rules, whitespace, indexed ledgers, Newsreader/Public Sans role separation, restrained semantic colors, and modest control corners. They do not introduce dashboard-card grids, nested enclosures, routine pills, gradients, fantasy decoration, or material simulation.
- Chronicle is the only warm editorial folio. Its `01–09` spine, serif reading voice, and continuous ruled sections remain distinct from the sans-led Overview, Evidence, History, upload, and operator surfaces.
- Mobile at 390×844 preserves product/campaign identity, current state, selected mode, and a safe action in the first viewport. Long French copy wraps without horizontal overflow; dialogs stack save, keep, and destructive actions in clear priority order.
- Light and dark modes preserve the same forest primary action, brass review attention, moss success, slate processing/evidence, and oxblood destructive roles. Status remains legible through text and icons rather than color alone.
- English campaign/session/Chronicle/transcript fixture content inside French chrome is intentional private/generated content, not mixed app copy. Native file-picker text follows the browser locale and is browser-owned; every surrounding app label/help/state remains French.
- The new first-visit screen is deliberately spare: private access purpose, one identity mode, three labeled inputs, and one primary account action. The denied surface is generic, calm, compact, and contains no private identity or campaign material.

## Accessibility, Privacy, And Regression

- Semantic headings, tabs, status/alert/dialog regions, accessible localized names, selected state, focus restoration, disabled duplicate actions, and keyboard/touch-compatible native controls pass focused component and Playwright assertions.
- Every captured flow asserts document-width containment. Dirty-dialog and operator tests assert focus containment/return; denied and member flows scan for storage paths, raw URLs, provider correlation, credentials, and private content.
- Full component validation passes 187 tests with four intentional evidence gates. Three unchanged non-failing Svelte `derived_inert` teardown warnings remain a Low test-infrastructure caveat outside localization behavior.
- Full default fake Playwright discovers 64 tests: 58 pass and six real-runtime/provider cases skip intentionally in 35.0 seconds. Every durable screenshot in the repository remains hash-identical after the default run.
- The focused default-read-only localization suite passes five member/editor/privacy journeys. Screenshot writing now requires `US028_WRITE_PLAYWRIGHT_EVIDENCE=true`; normal validation cannot silently rewrite committed evidence. Processing Safety evidence similarly requires `US025_WRITE_PLAYWRIGHT_EVIDENCE=true`.
- Strict TDD is not applicable to this evidence-only Task. Earlier runtime, formatter, guard, UI, editor, allowance, and operator Tasks retain their test-first/pragmatic evidence; T006 added terminal assertions and corrected two test assumptions about SSR loading copy and real UUID identifiers before green.

## Findings And Deferred Scope

- **Critical / High:** none.
- **Medium:** none.
- **Low:** three pre-existing Svelte teardown warnings in the aggregate component environment; native file-picker labels follow browser rather than interface locale; cross-device locale sync is not implemented. None changes app-owned localization, private records, or access behavior.
- **Deferred by accepted scope:** locale-prefixed public URLs, database/account locale sync across devices, campaign-content translation, translator/TMS workflows, RTL, more locales, paid-provider locale behavior, cloud deployment, and broad production readiness.

US-028 is complete for the accepted local M002 target. US-027 remains the independent, explicitly authorized and cumulatively capped paid-provider accounting/release axis.
