# US-028 - Use The Complete App In French Or English

## Status

implemented

## Story Type

Product User Story

## Story

As an `Invited Table Member` or `Admin / Operator`, I want to use the complete app-owned interface in French or English, so that I can understand and safely act on campaign, processing, review, publication, allowance, and operational states in my preferred supported language.

## Primary User Flow

A first-time visitor opens the app with a supported or unsupported browser-language preference. The interface resolves to French or English, with French as fallback, and exposes a visible language control. The person explicitly switches language, retains the same private route and campaign/session context, then reloads and revisits with the chosen locale preserved. An invited member can continue a normal campaign/session workflow and an operator can inspect processing safety in that locale. App-owned copy, formatting, metadata, and accessible names change; user-authored and generated campaign content does not. If unsaved review/correction work exists, the locale change cannot silently discard it. Durable side effects are limited to the locale preference and existing user actions; interface locale does not alter domain records. Sanitized seeded states support comprehensive dual-locale surface coverage, while same-story terminal browser flows prove the normal runtime path and US-027 exercises the final real-provider journey in one supported locale.

## Acceptance Criteria

- Given a first visit whose preferred browser language is French or English, when the app renders through SSR, then the matching supported interface locale is used; given an unsupported or absent preference, then French is used.
- Given a person explicitly chooses French or English, when they navigate, reload, or revisit later, then the selected interface locale persists without changing the campaign/session URL shape or losing their current context.
- Given any app-owned M001 or M002 surface, when it is viewed in either supported locale, then navigation, headings, actions, forms, validation, authentication guidance, denied/unavailable states, processing/retry states, review/publication states, allowance states, operator states, document metadata, and accessible names are complete in that locale without raw message keys, empty labels, or unintended mixed-language operational copy.
- Given a session/campaign name, vocabulary hint, raw-audio metadata value, transcript, campaign log, draft, official version, provider fact, or audit identifier, when the interface locale changes, then that content remains unchanged and its stored language fact is not rewritten.
- Given locale-sensitive dates, times, durations, counts, or monetary values, when the interface is French or English, then the values use the active interface locale while preserving the same underlying value.
- Given unsaved draft or correction work, when the person requests a locale change that would reload or replace the active editor, then the product prevents silent loss and requires a deliberate safe outcome before switching.
- Given concurrent French and English SSR requests, when both render, then each response has the correct isolated copy and `html[lang]`/direction without locale bleed.
- Given a non-member, unauthenticated person, invited member, or operator-only person, when they change interface locale or request a localized surface directly, then existing access/privacy behavior remains unchanged and no private content is revealed.
- Given the localization source and build validation, when catalogs compile, then both supported locales are complete and compatible, app-owned presentation copy is covered by the localization contract, and invalid/missing messages fail validation.
- Sanitized light/dark desktop/mobile evidence covers the shared shell, language control, campaign archive, session Overview/Chronicle/Evidence/History, denial/unavailable, allowance, and operator safety families in French and English; final review finds no unresolved Critical or High product-surface issue.

## Rules / Edge Cases

- Interface locale and session/transcript/campaign-log language are separate concepts.
- French is the fallback interface locale; French and English are the only M002 interface locales.
- Private routes remain stable and unprefixed when locale changes.
- Locale switching is available before and after authentication without becoming a campaign permission or account role.
- App-owned copy is localized; private/user-generated/provider content passes through unchanged.

## Dependencies

- Product direction: [Language And Localization Direction](../../../../PRODUCT_DIRECTION.md#language-and-localization-direction).
- Architecture: [ADR-022](../../../../decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md).
- For independent surface validation, use sanitized seeded campaign, processing, publication, allowance, and operator states.
- Same-story terminal browser flows own the real SvelteKit SSR/cookie/runtime path. US-027 owns the final real-provider journey and must exercise one supported locale without treating provider content as translated UI.

## Non-goals

- Automated or manual translation of transcripts, campaign logs, user-authored names, vocabulary hints, publication content, provider prompts, or provider payloads.
- Locale-prefixed/translated routes, public localized SEO pages, cross-device database preference, translator/TMS workflows, or locales beyond French and English.
- Right-to-left layout acceptance or locale-specific AI processing behavior.

## Open Questions

- Blocking: None.
- Non-blocking: A later public or multi-device milestone may add localized URLs or an account-synchronized preference through a separate decision.

## Source

- Milestone: [M002](../M002.md)
- Product direction: [Language And Localization Direction](../../../../PRODUCT_DIRECTION.md#language-and-localization-direction)
- Decision: [ADR-022](../../../../decisions/ADR-022-adopt-paraglide-js-for-french-and-english-interface-localization.md)
