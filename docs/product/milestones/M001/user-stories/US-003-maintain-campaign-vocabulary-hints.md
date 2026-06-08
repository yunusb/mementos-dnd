# US-003 - Maintain Campaign Vocabulary Hints

## Status

implemented

## Story

As an `Invited Table Member`, I want to maintain campaign-level vocabulary hints, so that the table can capture important names and DnD terms before processing sessions.

## Acceptance Criteria

- Given an invited table member opens campaign vocabulary hints, when they add a hint, then the hint is saved for the campaign.
- Given a saved campaign vocabulary hint exists, when an invited table member edits or removes it, then the campaign's saved hints reflect that change.
- Given no vocabulary hints exist, when an invited table member opens campaign vocabulary hints, then the campaign can still be used without creating any hints.

## Rules / Edge Cases

- Vocabulary hints are optional and campaign-level in M001.
- Vocabulary hints are lightweight names and terms, not managed glossary entries.
- The primary expected language is French with occasional English DnD vocabulary.

## Dependencies

- Campaign membership access from US-001 is required in production.
- For independent validation, use a seeded campaign and invited table member; upload and processing stories are not required.

## Task Mapping

- Completed: `US003-T001` - normalized existing Svelte UI foundations before vocabulary hints, so the add/edit/remove UI can reuse shadcn-svelte primitives and app-owned product components instead of extending duplicated Tailwind markup.
- Completed: `US003-T002` - extracted route-level presentation markup into app-owned components, so route files remain composition-only before vocabulary-hints UI controls are added.
- Completed: `US003-T003` - defined framework-free vocabulary-hints core contracts and access policy.
- Completed: `US003-T004` - added vocabulary-hints persistence adapters.
- Completed: `US003-T005` - exposed vocabulary-hints remote functions and server wiring.
- Completed: `US003-T006` - built member-facing vocabulary-hints UI.
- Completed: `US003-T007` - added US-003 acceptance, security, and validation evidence.

## Non-goals

- Full glossary management.
- Aliases.
- Relationships.
- Rules references.
- Session-specific hints.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
