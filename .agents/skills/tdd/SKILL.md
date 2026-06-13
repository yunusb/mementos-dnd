---
name: tdd
description: Use when implementing or reviewing behavior that can be driven by tests, especially framework-free core/domain/application services, policies, value objects, ports/SPIs, bug fixes, authorization/security rules, adapters with contracts, and regression-prone logic. Enforces red-green-refactor evidence and explicit not-applicable reasoning when strict TDD is not practical.
---

# TDD

Use test-driven development as the default implementation loop for behavior that has clear examples.

## Default Fit

Use strict TDD by default for:

- framework-free domain, policy, value-object, and application-service behavior;
- core service APIs, commands, queries, results, and SPIs;
- authorization, privacy, validation, concurrency, idempotency, billing, cost, and security rules;
- bug fixes and regressions;
- adapter contracts where fake/local infrastructure can prove story behavior before real integration.

Fake/local tests can prove contracts, policies, and independent User Story behavior. They do not prove release readiness for a promised external provider, deployment, queue, storage, auth, billing, or other operational integration unless the Task also includes explicit real-path evidence, an accepted deferral, or a named later release-readiness gate.

Use pragmatic test-first for:

- persistence adapters, remote functions, queues, and provider adapters, usually through contract or integration tests;
- Svelte/SvelteKit UI flows with important state, access-control, or error behavior.

Mark TDD not applicable for:

- mechanical docs/config edits;
- generated code and one-off scaffolding with no meaningful behavior;
- visual-only layout work where component or E2E checks are more useful after the first implementation.

## Red-Green-Refactor Loop

1. Identify one observable behavior from the Task, User Story, acceptance criterion, bug, or architecture constraint.
2. Write the smallest failing test that names that behavior in project language.
3. Run the narrowest relevant test command and capture the failure as red evidence.
4. Implement the smallest production change that makes the test pass.
5. Run the same narrow command and capture green evidence.
6. Refactor only after green, preserving behavior.
7. Run the broader validation gate required by the Task, including coverage when applicable.
8. Record red/green/refactor evidence in the work note or final summary.

For multi-case behavior, repeat the loop case by case instead of writing a large speculative implementation.

## Evidence Rules

Record:

- test file and behavior added first;
- red command and failure summary;
- green command and pass summary;
- broader validation command and coverage result when applicable;
- any explicit reason TDD was not applicable.

Do not claim TDD if the test was added after the implementation without first proving failure. In that case, call it validation, not TDD.

## Hexagonal Guidance

For hexagonal modules:

- core tests use fake SPIs and must not import SvelteKit, Drizzle, provider SDKs, `$lib/server/**`, or UI code;
- driver adapters should test translation, caller/context extraction, validation, and error mapping;
- driven adapters should use contract/integration tests against the core SPI shape;
- UI may show or hide affordances, but core tests must still prove policy enforcement.

## Review Checklist

- [ ] Was TDD applicable?
- [ ] If applicable, is there red evidence before production code?
- [ ] Does the green implementation satisfy only the intended behavior?
- [ ] Did refactoring happen only after green?
- [ ] Did broader validation and coverage pass or get marked not applicable?
- [ ] Are tests scenario-focused rather than coverage padding?
