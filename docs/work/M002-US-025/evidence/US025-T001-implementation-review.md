# US025-T001 Implementation Review

## Scope And Verdict

`US025-T001` establishes provider-independent global Operator Grant behavior inside the framework-free Membership and Access core. It adds grant, revoke, regrant, current-authority resolution, audit facts, optimistic revisions, and atomic actor-authority expectations without importing Better Auth, SvelteKit, persistence, provider, or campaign-content types.

**Pass.** No unresolved Critical, High, or Medium finding exists. PostgreSQL durability, the explicit local bootstrap/recovery driver, Better Auth subject mapping, and browser surfaces remain assigned to `US025-T002` through `US025-T005`.

## Behavioral Evidence

- An active operator can grant another authenticated person global authority; the new grant records subject, actor, timestamp, status, and revision.
- Grant and revocation each emit one core-owned audit fact. Duplicate and concurrent duplicate commands converge without another write or audit fact.
- Revocation increments the grant revision and denies the subject on the next authority query. Regranting creates a later attributed active revision rather than erasing audit history.
- Every accepted operator action resolves against the current grant reader: inspect processing safety, override user allowance, change deployment ceiling, and manage Operator Grants.
- The atomic change port carries the administrative actor's expected active-grant revision. If that actor is revoked between the authority read and the write, the change fails closed and no audit fact is appended.
- A campaign member without an Operator Grant remains denied from operational authority. An operator without campaign membership remains denied from campaign material. Grant mutation never writes campaign membership.
- Invalid revisions and timestamps fail at the Membership and Access domain boundary.

## TDD Evidence

1. **Red:** seven initial operator-authority cases failed because no Operator Grant entity, authority API, audit fact, or repository contract existed.
2. **Green:** the smallest core entity/policy/API/SPI/service implementation made grant, resolve, duplicate, revoke, deny-after-revoke, denial, and campaign-isolation cases pass.
3. **Refactor:** the mutation SPI was strengthened to verify the actor's expected grant revision in the same future persistence transaction as the target change; a revoke-during-write regression proves fail-closed behavior.
4. **Hardening:** action-matrix, concurrent duplicate, regrant revision, and invalid-value cases preserve the refactored contract.

## Validation

- Focused Operator Grant core: 13 cases pass.
- Membership and Access focused regression: the existing 22 membership/access cases and 13 new Operator Grant cases pass together.
- Full unit coverage: 31 files and 282 tests pass at 85.75% statements, 76.49% branches, 87.13% functions, and 85.69% lines.
- `npm run check`, `npm run lint`, `npm run check:boundaries`, and `git diff --check` pass. Lint includes zero hardcoded style debt, zero hardcoded app-copy debt, and 733 compatible French/English messages.
- No visible interface, migration, runtime configuration, private campaign data, live stack, or paid provider is involved; product-surface evidence is not applicable.

## Release-Risk Review

- The service reads authority for every query and does not accept Better Auth roles or cached role booleans.
- The grant has no campaign identifier or membership capability. Existing campaign authorization continues to consult only campaign membership.
- Successful change and audit data cross one atomic SPI operation with target optimistic revision and actor-authority revision. `US025-T002` must preserve both checks in one PostgreSQL transaction.
- Denials expose only `operator_authority_required` plus `conceal_operational_facts`; they do not return grant state, operational totals, or campaign references.
- The initial operator cannot self-register through this API. `US025-T002` owns a separate explicit, non-public, fail-closed bootstrap and recovery command.

## Remaining Gate

The core currently runs over fake readers/writers and a fixed clock. `US025-T002` must add additive PostgreSQL persistence, transactional audit, current Better Auth subject mapping, restart/revocation evidence, and a masked explicit bootstrap/recovery procedure. Until that closes, Operator Grants are not deployably reachable or durable.
