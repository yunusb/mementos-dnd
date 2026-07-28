# Membership and Access Rules

## Actors

- `Authenticated Person`: A known product user.
- `Invited Table Member`: An authenticated person with campaign membership.
- `Non-member`: A person without campaign membership for the campaign.
- `Admin / Operator`: An authenticated person with a durable global Operator Grant for allowance overrides and redacted operational visibility.

## Commands / Queries

- `Authorize Campaign Material Access`: Decide whether an authenticated person may access or change campaign-scoped material.
- `List Accessible Campaign Materials`: Return only campaign/session material visible to an authenticated person.
- `Grant Operator Authority`: Add a durable audited Operator Grant through an authorized administrative driver.
- `Revoke Operator Authority`: Remove a durable audited Operator Grant.
- `Resolve Operator Authority`: Decide whether an authenticated person may perform an operational action.

## Rules And Invariants

- Default access is deny unless campaign membership proves the person is an invited table member.
- An invited table member can access Campaign Record and Campaign Knowledge materials for that campaign through M005.
- A non-member must not receive campaign materials through normal navigation, direct session links, or session discovery.
- Campaign Record and Campaign Knowledge must ask Membership and Access before a person exposes or changes campaign-scoped materials.
- ADR-027 internal projection delivery is not a person Access Decision, Campaign Membership, or Operator Grant. Its server-only authority is restricted to applying bounded derived source facts and cannot be reused for user reads, proposal decisions, or verified Campaign Knowledge mutations.
- M003–M005 retain the existing no-public-links, no-guest-access, no-private-DM-material, no-spoiler-visibility, and no-fine-grained-role posture.
- Authentication is required before membership can be evaluated.
- Operator authority is global and provider-independent; Better Auth supplies identity but does not own the grant.
- Operator authority never creates campaign membership and never grants private campaign-material access.
- Grant, revocation, and use for allowance override are audit-relevant facts.

## Deferred Rules

- Invitation management UI and lifecycle.
- Removed-player historical access policy.
- Campaign ownership transfer.
- Public sharing and guest links.
- Private DM-only materials and spoiler controls.
- Fine-grained roles or section-level permissions.
- Billing seats or organization-level permissions.
