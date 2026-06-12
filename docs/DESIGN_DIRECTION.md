# Design Direction

## Purpose

This living document defines the product-level design direction for Mementos DnD. It guides story design, task planning, implementation review, and future product-surface decisions.

It is intentionally implementation-agnostic. It does not choose component libraries, frontend frameworks, route structure, providers, storage, authentication, or persistence. Tailwind CSS may be considered a compatibility constraint for styling tokens, but the direction below describes product experience rather than implementation mechanics.

## Product Experience Thesis

Mementos DnD should feel like a shared campaign memory workspace: calm, legible, collaborative, and respectful of long-running tabletop stories.

The product should not feel like a marketing landing page, a decorative fantasy dashboard, or a generic admin panel. It should help invited table members quickly understand what happened in the campaign, what materials are available, what still needs review, and what they can safely do next.

## Design Principles

- Start from the campaign context. A user should quickly understand which campaign, session, record, or processing state they are looking at.
- Make access and identity visible when they affect the experience. Local development, invited member access, denied access, and admin capability should not be mysterious.
- Prefer product surfaces over placeholder pages. The first screen should be useful, not promotional.
- Design every important state. Empty, denied, loading, unavailable, validation, success, conflict, and failure states are part of the product.
- Keep private campaign material protected. Access-denied and unauthenticated states should explain the situation without leaking sensitive content.
- Favor repeated-use clarity. The app should support scanning, reviewing, editing, and returning later.
- Use restrained tabletop flavor. A small amount of campaign atmosphere is appropriate; heavy parchment/fantasy theming is not.

## Visual Direction

- Overall tone: restrained, warm, focused, and document-aware.
- Layout: clear hierarchy, stable page structure, and enough density for repeated use.
- Surfaces: campaign and session pages should feel like workspaces for shared records, not cards scattered on a landing page.
- Typography: strong but not oversized page titles; compact headings inside panels and tools; readable body copy for long campaign material.
- Color: neutral foundation with functional accents for status, action, and warning. Avoid one-note palettes.
- Spacing: consistent rhythm; avoid oversized empty gaps on mobile or desktop unless they serve comprehension.

## Information Architecture Direction

The product should progressively move from campaign overview to session material to review and publication:

1. Campaign identity and membership/access context.
2. Visible sessions and their processing/review/publication state.
3. Session materials such as raw audio, transcript, draft campaign log, vocabulary hints, and latest official record.
4. Review/edit/publish actions when permitted.
5. Operational or admin visibility only when the actor needs it.

Navigation should keep the current campaign and session context available. A user should not need to infer context from the URL.

## Interaction Direction

- Primary actions should be obvious and near the state they affect.
- Destructive or irreversible actions should show clear consequence and recovery expectations.
- Forms should provide inline validation and preserve user input where possible.
- Async work should show progress or pending state without implying completion too early.
- Disabled states should explain why an action is unavailable when the reason is not obvious.
- Local fake/test identity should be understandable during development so mobile or Tailscale testing is not confusing.

## State Design

Important product states must explain:

- what is happening;
- why the user sees this state;
- what is hidden or unavailable;
- what the user can do next.

Access states are first-class states. A non-member, unauthenticated user, invited member, and admin may see different affordances, but no state should look broken by default.

Empty states should distinguish between "nothing exists yet", "nothing is visible to you", "processing has not produced this yet", and "this request cannot open the material".

## Responsive Direction

Mobile is a primary validation target, not a compressed desktop fallback.

- The first screen should carry useful campaign/session context on mobile.
- Primary actions should remain reachable without awkward scrolling.
- Long material should be readable in a single-column flow.
- Navigation and state summaries should not overlap browser UI, system overlays, or each other.
- Large blank vertical gaps should be treated as a design defect unless intentionally used.

## Accessibility Baseline

- Use semantic structure for headings, forms, buttons, links, lists, and tables.
- Preserve keyboard navigation and visible focus.
- Pair labels and descriptions with inputs and errors.
- Do not rely on color alone for status.
- Ensure responsive text does not overlap, truncate critical meaning, or overflow controls.
- Keep state messages specific and concise.

## Content Tone

The product should speak plainly and specifically.

- Prefer "No sessions visible to you" over vague empty copy when access matters.
- Prefer "Sign in or choose a local test persona" over a generic unavailable state in local development.
- Prefer "Processing has not produced a campaign log yet" over "Unavailable" when the system state is known.
- Avoid marketing claims inside authenticated workflow surfaces.

## Anti-Patterns

- Generic landing pages as the main app experience.
- Decorative fantasy visuals that reduce clarity.
- Large empty first screens with a single button and no app context.
- Unavailable states with no identity, access, or recovery explanation.
- Nested cards and repeated card grids where a workspace, list, document, or table would be clearer.
- Mobile screens that pass tests but do not explain where the user is or what to do.
- Treating component-library correctness as product-surface quality.

## Relationship To Other Direction Docs

Product discovery defines the problem, actors, language, and outcomes.

This document defines the product-surface direction that should shape milestone planning, story design, architecture direction, task breakdown, implementation, and review.

Architecture direction defines the technical choices and boundaries that support the product and design direction. Technical direction should not force the look and feel by accident.

Per-story `DESIGN.md` files translate this direction into concrete story-level surfaces, state matrices, and low-fidelity wireframes before frontend task breakdown.

## Readiness

This direction is stable enough to guide M001 story design and architecture updates. It should be revisited when product discovery changes the target actor, core workflow, privacy model, or primary product artifact.

