# ADR-002: Implement Contexts as Modules in One Deployable Application

**Status:** accepted
**Date:** 2026-06-01
**Related Milestone/User Stories:** [M001](../product/milestones/M001/M001.md), [US-001](../product/milestones/M001/user-stories/US-001-share-session-materials-with-the-table.md)
**Affected Contexts:** Campaign Record, Membership and Access

## Context

ADR-001 accepts `Membership and Access` as a separate bounded context from `Campaign Record`. The remaining architecture choice is whether this separation should be implemented as separate deployable services or as clear modules inside one deployable application.

M001 is still documentation-only and has no existing codebase, runtime, deployment pipeline, database, or service infrastructure. The first production story needs strong authorization boundaries, but it does not require independent scaling, independent deployment, or network isolation between the two contexts.

## Decision

Implement `Campaign Record` and `Membership and Access` as separate bounded-context modules inside one deployable application for M001.

The modules must have explicit public interfaces. `Campaign Record` must call Membership and Access through those interfaces for authorization decisions rather than querying or duplicating membership policy directly.

Do not create separate deployable services for these contexts in M001.

## Alternatives Considered

- Separate deployable services: gives strong runtime isolation and independent scaling, but adds network contracts, deployment overhead, distributed tracing, failure modes, and local development complexity before the product needs them.
- Single unstructured application module: fastest to start, but erodes the accepted context split and increases the risk that access policy becomes scattered through Campaign Record code.

## Rationale

The modular-monolith shape preserves the domain boundary the user wants while keeping delivery cost low. It lets task breakdown enforce explicit module contracts, policy ownership, and access checks without introducing premature service infrastructure.

## Consequences

### Positive

- Keeps the `Membership and Access` boundary visible from the first implementation task.
- Avoids service-to-service network, deployment, and observability overhead during M001.
- Allows shared application runtime and simpler transactional consistency where needed.
- Keeps future service extraction possible if access rules, traffic, or team ownership justify it.

### Negative / Risks

- Module boundaries need discipline and tests because runtime isolation will not enforce them.
- A shared database can blur ownership if task breakdown does not require clear table/module ownership.
- Later service extraction may require contract hardening and data migration if access grows independently.

## Reversibility

This is reversible. If access rules become complex, need independent scaling, or require a different operational/security posture, the in-process Membership and Access interface can become a service contract. Reversal becomes harder if implementation bypasses the module interface or allows cross-context data writes.

## Validation

- Task breakdown must include module-boundary validation for Membership and Access policy usage.
- Implementation validation must show Campaign Record access paths call the Membership and Access interface for member and non-member scenarios.
- Review must flag direct membership-policy duplication or unauthorized cross-context data writes as architecture violations.
