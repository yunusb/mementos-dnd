# ADR-019: Adopt Better Auth for M001 Identity

**Status:** accepted
**Date:** 2026-06-17
**Related Milestone/User Stories:** M001, US-020
**Affected Contexts:** Membership and Access, Campaign Record, Session Processing

## Context

M001 needs authenticated identity for invited table members, but campaign membership and material authorization already belong to the `Membership and Access` bounded context. The project also needs a smooth path from fake/local development to local containers, then possibly Hetzner Docker Compose or Cloudflare.

WorkOS AuthKit was previously accepted as the managed identity provider. The user has now explicitly chosen Better Auth instead. Better Auth is a TypeScript auth library with SvelteKit integration and database adapters, including Drizzle/Postgres support. That better matches the current local container-first direction because auth can use the app's Postgres/Drizzle persistence path instead of requiring a managed identity-provider account for the first real-provider environment.

Reference docs: [Better Auth introduction](https://better-auth.com/docs/introduction), [SvelteKit integration](https://better-auth.com/docs/integrations/svelte-kit), [database concepts](https://better-auth.com/docs/concepts/database), and [Drizzle adapter](https://better-auth.com/docs/adapters/drizzle).

## Decision

M001 will use Better Auth for authenticated identity and session management instead of WorkOS AuthKit.

- Better Auth establishes the authenticated subject and session for SvelteKit/server driver adapters.
- Membership and Access remains the owner of campaign membership, invited table-member authorization, visible campaign/session filters, and all campaign-material access decisions.
- Better Auth user, session, account, and verification persistence belongs in server-only infrastructure and Drizzle/Postgres migrations.
- Core context APIs and SPIs must use core-owned authenticated-subject or actor types, not Better Auth session, user, request, or provider DTOs.
- Fake/local auth remains the default for local development and CI.
- Real Better Auth wiring is opt-in through explicit runtime gates such as `ENABLE_REAL_BETTER_AUTH`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `BETTER_AUTH_DATABASE_ADAPTER=drizzle_postgres`.
- No campaign authorization rule may be implemented inside Better Auth hooks or plugins unless the same rule is exposed and owned by Membership and Access.

ADR-008, ADR-012, and ADR-018 are amended where they named WorkOS/AuthKit. Their deployment, local-first, and container-first direction remains accepted, but the identity provider is now Better Auth.

## Alternatives Considered

- Keep WorkOS AuthKit: stronger managed-identity posture and potential enterprise organization features, but it adds provider dependency and account setup to the local real-provider path.
- Use Better Auth: aligns with TypeScript/SvelteKit, Drizzle/Postgres, local containers, and low fixed cost, but shifts auth schema, cookie/session configuration, upgrades, and security review into the application.
- Build custom auth: maximum control and no provider/library lock-in, but unnecessary security risk and implementation burden for M001.

## Rationale

Better Auth wins now because it keeps the first deployable path closer to the accepted local-container architecture: app, worker, Postgres, private storage, and Mistral provider adapters. It avoids a separate managed-auth provider as an early release-readiness dependency while preserving explicit auth boundaries through hexagonal architecture.

The decision is acceptable only because Membership and Access already owns the domain authorization policy. Better Auth should provide identity/session mechanics; it should not become the place where campaign access rules are hidden.

## Consequences

### Positive

- Reduces fixed external-provider dependency for the prototype and local real-provider target.
- Keeps auth persistence aligned with Drizzle/Postgres migrations already required by the app.
- Gives a smoother Hetzner Docker Compose path because the same app/Postgres setup can host auth data.
- Keeps Cloudflare possible by using Better Auth's SvelteKit/server integration with external Postgres, preferably Neon for the Cloudflare target.

### Negative / Risks

- The project now owns more auth operational responsibility than with a managed identity provider.
- Auth tables and migrations become part of release-readiness validation.
- Cookie/session configuration, origin URLs, secret rotation, and HTTPS/proxy behavior must be validated for local, Hetzner, and Cloudflare targets.
- Future enterprise SSO or organization features may require Better Auth plugins or a later provider reassessment.

## Reversibility

This decision is moderately reversible while M001 has few users. Reversal would require migrating users/sessions/accounts and replacing SvelteKit auth wiring, but campaign membership and access policy should remain stable if driver adapters continue translating authenticated subjects into core-owned actor types.

Evidence that could change the decision includes a Better Auth security limitation, migration limitation, deployment incompatibility, or plugin gap that blocks M001 release readiness.

## Validation

Task breakdown and implementation must prove:

- default local development and CI keep fake/local auth without real Better Auth secrets;
- real Better Auth mode fails closed unless target mode, secret, base URL, and Drizzle/Postgres database adapter are explicit;
- Better Auth package imports stay in server-only driver/infrastructure code and do not enter context core;
- Better Auth migrations or Drizzle schema changes run against local Postgres;
- SvelteKit hooks or route handlers translate Better Auth sessions into core-owned authenticated subjects;
- invited-member and non-member access checks still go through Membership and Access;
- logs and operational records do not contain auth secrets, session tokens, cookies, raw audio, transcript content, or campaign-log content.
