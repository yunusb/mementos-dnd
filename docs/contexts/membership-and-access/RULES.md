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
- An invited table member can access M001 raw audio, draft transcripts, draft campaign logs, and published session records for that campaign.
- A non-member must not receive campaign materials through normal navigation, direct session links, or session discovery.
- Campaign Record must ask Membership and Access before exposing or changing campaign-scoped materials.
- M001 has no public links, guest access, private DM notes, spoiler visibility, or fine-grained roles.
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
