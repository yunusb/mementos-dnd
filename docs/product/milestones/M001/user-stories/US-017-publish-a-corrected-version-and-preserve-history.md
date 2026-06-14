# US-017 - Publish a Corrected Version and Preserve History

## Status

implemented

## Story

As an `Invited Table Member`, I want to publish a corrected version while older versions remain available, so that the table can fix mistakes without rewriting history.

## Acceptance Criteria

- Given a correction draft exists, when an invited table member publishes it using the same confirmation and permission rules as US-015, then a new published version becomes the latest official version.
- Given a new corrected version is published, when an invited table member opens version history, then older published versions remain available with version numbers and a current / older distinction.
- Given an older published version exists, when a correction is published, then that older version is not mutated in place.

## Rules / Edge Cases

- Corrections follow the same publication rules as US-015.
- Older published versions remain available in version history.
- Corrected versions use the same snapshot boundary as ADR-007: campaign-log snapshot plus supporting transcript snapshot/reference, not raw audio.

## Dependencies

- US-016 provides the normal correction draft path in production.
- US-015 defines publication behavior in production.
- For independent validation, use a seeded correction draft, seeded older published versions, and a fake confirmation path.

## Non-goals

- Published-record deletion.
- Compare/restore UX beyond basic access to prior versions unless architecture direction finds it necessary.

## Open Questions

- None blocking.

## Design Status

- Story design is ready and reviewed on 2026-06-14 in [US-017 Design](../../../../work/M001-US-017/DESIGN.md).

## Task Breakdown Status

- Drafted on 2026-06-14 in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).
- Reviewed on 2026-06-14 with a pass verdict in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).
- `US017-T001` is complete with TDD, validation, and implementation review evidence recorded in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).
- `US017-T002` is complete with pragmatic test-first persistence, validation, and implementation review evidence recorded in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).
- `US017-T003` is complete with remote-driver TDD, validation, and implementation review evidence recorded in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).
- `US017-T004` is complete with component/browser validation and implementation review evidence recorded in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).
- `US017-T005` is complete with final acceptance, security/privacy, product-surface, boundary, coverage, integration, browser, build, redaction/no-real-provider, review, handoff, and lifecycle evidence recorded in [US-017 Tasks](../../../../work/M001-US-017/TASKS.md).

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
