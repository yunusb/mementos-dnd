# US-001 - Share Session Materials With the Table

## Status

implemented

## Story

As an `Invited Table Member`, I want campaign membership to control access to session materials, so that the whole table can use the same shared campaign record.

## Acceptance Criteria

- Given an invited table member belongs to a campaign, when they open a session, then they can access the raw audio, draft transcript, draft campaign log, and published session record for that campaign.
- Given a person is not an invited table member, when they use normal navigation, direct session links, or session discovery to access campaign session materials, then the product does not expose those materials.
- Given a session record is published, when any invited table member opens the campaign, then the latest published version is visible as the official session record.

## Rules / Edge Cases

- Campaign membership is the MVP access boundary.
- Any invited table member can publish in M001.

## Dependencies

- Campaign membership exists and is owned by the Membership and Access context.
- This story is the production access prerequisite for the other M001 stories.
- For independent validation, campaign membership and sessions can be seeded or faked; upload and processing stories are not required.

## Execution Tasks

- Detailed task plan: [US-001 TASKS.md](../../../../work/M001-US-001/TASKS.md)
- Current task status: `US001-T001` through `US001-T007` completed.
- Validation status: acceptance, security, import-boundary, redaction, and access-denial operational-record evidence is recorded in the task plan.

## Non-goals

- Public links.
- Guest access.
- Private DM notes.
- Spoiler visibility.
- Fine-grained roles.

## Open Questions

- None blocking.

## Source

- Milestone: [M001.md](../M001.md)
- Discovery: [CHECKPOINT.md](../discovery/CHECKPOINT.md)
- Decisions: [DECISIONS.md](../discovery/DECISIONS.md)
