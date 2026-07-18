# US-028 Design — Use The Complete App In French Or English

## Source

- [US-028](../../product/milestones/M002/user-stories/US-028-use-the-complete-app-in-french-or-english.md)
- [M002](../../product/milestones/M002/M002.md)
- [Language and Localization Direction](../../PRODUCT_DIRECTION.md#language-and-localization-direction)
- [Design](../../DESIGN.md)
- [ADR-022](../../decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md)

## Actor And Job

The actors are an `Invited Table Member` using the campaign workspace and an `Admin / Operator` using Processing Safety. They need to understand the complete app-owned interface in French or English without changing the language or content of the table's private record.

The interface should feel authored in both languages, not like one primary language plus partially translated labels. Language selection is a quiet global preference, not a campaign setting, processing option, or prominent onboarding step.

## Primary User Flow

Start state: a first-time visitor opens the app with French, English, or another browser-language preference and no explicit locale cookie.

Action sequence:

1. The app renders in the supported preferred language, or French when no supported preference exists.
2. The person finds a compact language control in the shared shell and sees the current language by its own name.
3. They choose `Français` or `English` and remain in the same campaign/session or operator context.
4. They reload and revisit; the explicit choice remains active through SSR and hydration.
5. They continue normal capture, processing, review, publication, allowance, or operator work in that locale.
6. If unsaved editing exists, they save, cancel, or deliberately accept the stated consequence before a language change can replace the active editor.

Terminal product state: app-owned copy, formatting, document metadata, accessible names, and language metadata consistently use the chosen locale across desktop/mobile and light/dark modes; private campaign content is unchanged and access rules remain identical.

Durable side effects: only the explicit interface-locale preference and ordinary user actions persist. Interface locale does not alter campaign, session, transcript, campaign-log, publication, processing, allowance, or operator records. Sanitized seeded states provide broad dual-locale visual coverage; same-story browser flows prove first-visit resolution, persistence, stable routes, isolation, and privacy. US-027 later exercises the real-provider journey in one supported locale.

## Surfaces

### Shared Language Control

- Lives with account/theme actions in the shared archive header and remains available before authentication.
- Shows the current language using `Français` or `English`; it does not use national flags.
- Opens one compact choice surface with both languages and a visible selected state.
- Remains secondary to the current page's product action and does not become a large selector card or onboarding gate.
- Uses the same placement and interaction pattern on campaign, session, denied, unavailable, and operator surfaces.

### Localized Surface Families

- Shared shell, home/start, account/authentication orientation, campaign archive, session ledger, and vocabulary support.
- Session `Overview`, `Chronicle`, `Evidence`, and `History`, including capture, processing, retry, editing, stale conflict, publication, correction, deletion, and access states.
- M002 allowance preflight, throttling, retained-audio recovery, and Processing Safety/operator surfaces.
- Document titles, descriptions where present, accessible navigation/control names, validation, status announcements, confirmations, dates, times, durations, counts, and monetary values.

Private campaign/session names, user-authored text, transcript/campaign-log content, raw-audio metadata values, source material, provider facts, and audit identifiers use their stored/original values inside the localized chrome.

## First-Screen Contract

On the first mobile viewport and top desktop region:

- product identity, current campaign/session or safe standalone state, current material/operational state, and primary action remain dominant;
- the current interface language is discoverable beside account/theme controls without competing with the primary action;
- all visible app-owned copy and accessible names use one locale;
- the root document language matches the visible interface;
- a language change preserves the visible route/context or explains why an unsaved editor requires a decision first.

Do not add a language hero, locale card grid, flag decoration, duplicated mobile/desktop selector, or language-specific route summary.

## State Matrix

| State                                      | User sees                                                       | User can do                          | Intentionally hidden/unchanged    | Evidence expectation          |
| ------------------------------------------ | --------------------------------------------------------------- | ------------------------------------ | --------------------------------- | ----------------------------- |
| First visit, French preferred              | Complete French shell and content chrome                        | Continue or choose English           | Locale internals/cookie           | SSR desktop/mobile            |
| First visit, English preferred             | Complete English shell and content chrome                       | Continue or choose French            | Locale internals/cookie           | SSR desktop/mobile            |
| First visit, unsupported/absent preference | Complete French fallback                                        | Continue or choose English           | Detection failure detail          | Focused SSR test              |
| Explicit choice persisted                  | Selected language, unchanged route/context                      | Navigate, reload, revisit            | Cookie value                      | Terminal browser flow         |
| Switch pending, safe surface               | One clear pending transition                                    | Wait; avoid duplicate selection      | Intermediate mixed copy           | Component/browser interaction |
| Unsaved review/correction work             | Localized consequence and save/cancel/deliberate switch choices | Preserve work or switch deliberately | Silent discard                    | Desktop/mobile interaction    |
| Locale resolution unavailable/invalid      | Complete French safe fallback                                   | Continue; choose language again      | Raw runtime error/message key     | Focused integration           |
| Missing/invalid catalog message            | Build/validation failure, never a release UI                    | Fix before release                   | Raw key in user surface           | Compile/guard test            |
| User/private/generated content             | Localized surrounding chrome; original content                  | Use normal workflow                  | Automatic translation             | Both locales                  |
| Non-member/unauthenticated                 | Localized generic access guidance                               | Sign in or return                    | Private campaign identity/content | Direct-link evidence          |
| Operator without campaign membership       | Localized redacted Processing Safety and normal campaign denial | Use allowed operator action only     | Campaign materials                | Security E2E                  |
| Concurrent SSR locales                     | Correct independent French and English responses                | Continue normally                    | Other request's locale            | Concurrency integration       |

## Low-Fidelity Wireframes

### Desktop Shared Header

```text
+--------------------------------------------------------------------------------+
| Mementos             Campaign / Session context        Français ▾  Theme  User |
+--------------------------------------------------------------------------------+
| Current state and one primary action                                          |
| ...                                                                            |
```

```text
Language
● Français
○ English
```

### Mobile Header

```text
+--------------------------------------+
| Mementos             FR ▾  Theme User|
| Campaign / Session 07                |
| Current state                        |
+--------------------------------------+
| Primary work and action              |
```

The compact `FR` trigger may be used only when its accessible name includes the current language and the expanded choices use `Français` and `English`.

### Unsaved Work Confirmation

```text
+--------------------------------------------------+
| Change interface language?                       |
| Your unsaved Chronicle edits are not saved yet.  |
| Save or cancel the language change to keep them. |
|                                                  |
| [ Save and continue ]  [ Keep editing ]          |
| [ Discard edits and change language ]            |
+--------------------------------------------------+
```

The destructive option is subordinate and explicit. When the runtime can switch safely without replacing editor state, no confirmation is needed.

## Interaction Notes

- The control labels languages by their own names: `Français` and `English`.
- An explicit choice takes priority over browser preference on later visits.
- A safe locale switch preserves the pathname, query, campaign/session selection, selected session mode, theme, and access state.
- Avoid translating user/private/generated values embedded in localized sentences. Structure copy so values remain parameters and are never sent to translation tooling.
- Error/result codes are localized at the presentation boundary. Core errors and stored records do not contain translated UI sentences.
- The current locale determines date/time/duration/number formatting but never changes authoritative units or persisted values.
- When switching requires reload, pending upload transfers, processing work, and saved drafts remain durable; only unsaved client editor state requires deliberate handling.

## Responsive Notes

- Desktop places the language control beside theme/account actions; mobile uses the same single control in the compact header.
- French copy often runs longer than English. Controls and ledger rows must wrap or reflow without truncating essential actions, increasing horizontal overflow, or turning every row into a card.
- Chronicle reading measure and numbered spine remain stable in both languages; app-owned headings may wrap, while private content keeps its original layout rules.
- Dialog actions stack in safe priority order on narrow screens and do not sit behind browser controls.

## Accessibility Notes

- Root `lang` and direction match the active interface for every SSR response.
- The language trigger exposes its purpose and current value; the choice surface exposes selected state and works by keyboard/touch.
- Focus returns to the trigger after cancel, or moves predictably to the preserved page heading after a successful change.
- Status announcements after a change use the newly active locale and do not announce every rerender.
- Visible labels and accessible names use the same locale. Do not leave English-only screen-reader text under French visible copy.
- Locale-sensitive values remain understandable without relying on abbreviations alone.

## Visual Notes

- Follow the `Editorial Ledger` direction in [Design](../../DESIGN.md). Localization changes copy and control fit, not the visual register.
- The language control is flat, compact, sans-led, and secondary. It may reuse the existing account/theme action rhythm and modest focus treatment.
- Do not use flags, globe hero icons, gradient language cards, large pills, nested settings cards, or fantasy decoration.
- French and English surfaces must preserve the same numeric gutter, hairline rules, typographic roles, semantic colors, and one-primary-action hierarchy.

## Validation Plan

- Store sanitized dual-locale rendered evidence under `docs/work/M002-US-028/evidence/`.
- Capture a balanced light/dark desktop/mobile matrix for the shared shell/language control, campaign archive, each session mode, access denial/unavailable, allowance recovery, and Processing Safety. Do not multiply every rare state by every viewport when component/behavior evidence already proves copy completeness; keep representative rendered proof for each surface family and locale.
- Prove first-visit French, first-visit English, unsupported-language French fallback, explicit selection, reload/revisit persistence, stable pathname/query/context, and concurrent SSR isolation.
- Prove unsaved Chronicle/correction safety, upload/processing durability during switching, and unchanged private/generated content.
- Compile/validate both catalogs and run the executable no-hardcoded-app-copy/missing-message contract.
- Check localized document metadata, accessible names, focus, announcements, contrast, long French labels, tabular formatting, and no horizontal overflow.
- Run member, non-member, unauthenticated, and operator-only privacy journeys in both locales without committing private content.
- Final product-surface review must compare evidence with [Design](../../DESIGN.md) and this document; unresolved Critical or High findings block US-028 and M002 completion.

## Open Questions

- Non-blocking: public localized URLs and account-synchronized locale preference remain deferred to a later public/multi-device outcome.
- Non-blocking: locale additions beyond French and English require separate product/design validation, especially before accepting right-to-left behavior.

## Readiness

The story design is ready for Task breakdown. It preserves the Editorial Ledger composition and existing private workflow URLs while making complete French/English interface quality an M002 acceptance condition.
