# ADR-001: Split Membership and Access From Campaign Record

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-001](../product/milestones/M001/user-stories/US-001-share-session-materials-with-the-table.md)
**Affected Contexts:** Campaign Record, Membership and Access

## Context

M001 starts with campaign membership as the access boundary for raw audio, draft transcripts, draft campaign logs, and published session records. The first user story requires invited table members to access shared session materials and non-members to receive no exposure through navigation, direct links, or discovery.

Earlier discovery kept `Membership and Access` as a candidate future context because MVP permissions are simple. The accepted architecture preference is to make this separation explicit now, because access rules protect sensitive campaign materials and are likely to grow separately through roles, public links, private DM notes, removed-player policy, invitations, or billing.

## Decision

Create `Membership and Access` as a current bounded context for M001.

`Membership and Access` owns campaign membership, the `Invited Table Member` authorization concept, and allow/deny access decisions for campaign materials.

`Campaign Record` owns session memory content and lifecycle: campaigns, sessions, raw audio references, transcript drafts, campaign log drafts, publication, published versions, and vocabulary hints. Campaign Record depends on Membership and Access before exposing or changing campaign-scoped materials.

## Alternatives Considered

- Keep membership inside Campaign Record: simpler for MVP, but blurs a sensitive boundary and makes future permission growth harder to isolate.
- Use only app-level authorization checks: fastest initially, but weakens the domain model and increases the risk of direct-link or discovery leaks.

## Rationale

The split protects a high-risk invariant from the first production story: campaign materials are visible only to invited table members. It also preserves future options for public sharing, guest access, private DM material, and roles without forcing those concepts into the Campaign Record model.

## Consequences

### Positive

- Access policy has an explicit owner.
- Campaign Record can focus on session memory, drafts, publication, and versions.
- Security review and task breakdown can trace every material access path back to one policy boundary.
- Later permission growth has a natural home.

### Negative / Risks

- The MVP has an extra context boundary before there is implementation code.
- Task breakdown must avoid overbuilding invitation, role, or organization features that are still out of scope.
- If the physical deployment is split too early, delivery and testing overhead may increase.

## Reversibility

This is easy to revise while the project is still documentation-only. After implementation, reversing the split would require consolidating membership records, policy checks, tests, and contracts into Campaign Record. Evidence that would change this decision: access remains permanently trivial and the context boundary creates more coordination cost than protection.

## Validation

- Task breakdown must require membership checks for all raw audio, draft transcript, draft campaign log, and published session record reads or writes.
- Implementation validation must include member and non-member scenarios for normal navigation, direct session links, and discovery/listing paths.
- Architecture review must confirm that public links, guest access, private DM notes, spoiler visibility, and fine-grained roles remain out of M001 scope.
