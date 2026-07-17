# Tailscale Origin Write-Path Incident Retrospective

## Work Reviewed

The built local Compose stack was advertised as reachable over Tailscale, but an authenticated table member could not add a campaign vocabulary hint or create a session from that origin.

## Intended Outcome

A table member opening the configured local stack from a mobile device should be able to authenticate, create or open a campaign, maintain its vocabulary hints, and create sessions with durable Postgres side effects.

## Actual Outcome And Impact

Page loads and read queries returned HTTP 200 over Tailscale, while SvelteKit remote-command POSTs returned HTTP 403 before reaching application authorization or persistence. The UI therefore looked healthy but its two reported write journeys were unusable.

## Root Cause

The Compose app hard-coded SvelteKit's canonical `ORIGIN` to `http://localhost:56003`. The browser used a different Tailscale origin. Better Auth already trusted the network origin, but that setting does not override SvelteKit's remote-command cross-site protection.

The validation gap was procedural: the earlier network-access check proved only a GET. Existing isolated Playwright stacks also use one matching base URL and canonical origin, so they correctly exercised product behavior without reproducing this deployment mismatch.

## What Worked

- A safe origin probe separated SvelteKit transport rejection from authentication, authorization, and database failures.
- A synthetic Better Auth browser flow reproduced the failure on the running stack without using private campaign content or paid providers.
- TDD captured canonical-origin alignment, including stale Better Auth environment values, before the runtime helper was changed.
- The fixed live flow proved campaign creation, one vocabulary hint, and two sessions through the Tailscale URL, verified durable rows, and removed all synthetic records afterward.

## Follow-Up Actions

- **Done — implementation, High:** add `--public-url` / `MEMENTOS_PUBLIC_URL`, normalize it as the Compose canonical origin, and align SvelteKit plus Better Auth configuration.
- **Done — implementation, High:** add focused regression coverage for public-origin selection, stale auth-URL override, and trusted-origin merging.
- **Done — handoff-writer, Medium:** document the canonical mobile/Tailscale startup command and the requirement to use the same URL for write actions.
- **Adopt for future network-host claims — review, High:** validate at least one authenticated remote-command write and its durable side effect. A reachable page or HTTP 200 GET is supporting evidence, not terminal flow evidence.

## Recommended Next Skill

`handoff-writer` should preserve the repaired running-stack state and fresh validation evidence in `docs/STATE.md`.
