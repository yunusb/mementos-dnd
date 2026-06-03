# Membership and Access Rules

## Actors

- `Authenticated Person`: A known product user.
- `Invited Table Member`: An authenticated person with campaign membership.
- `Non-member`: A person without campaign membership for the campaign.

## Commands / Queries

- `Authorize Campaign Material Access`: Decide whether an authenticated person may access or change campaign-scoped material.
- `List Accessible Campaign Materials`: Return only campaign/session material visible to an authenticated person.

## Rules And Invariants

- Default access is deny unless campaign membership proves the person is an invited table member.
- An invited table member can access M001 raw audio, draft transcripts, draft campaign logs, and published session records for that campaign.
- A non-member must not receive campaign materials through normal navigation, direct session links, or session discovery.
- Campaign Record must ask Membership and Access before exposing or changing campaign-scoped materials.
- M001 has no public links, guest access, private DM notes, spoiler visibility, or fine-grained roles.
- Authentication is required before membership can be evaluated.

## Deferred Rules

- Invitation management UI and lifecycle.
- Removed-player historical access policy.
- Campaign ownership transfer.
- Public sharing and guest links.
- Private DM-only materials and spoiler controls.
- Fine-grained roles or section-level permissions.
- Billing seats or organization-level permissions.
