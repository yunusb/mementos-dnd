# Membership and Access Context

## Purpose

The Membership and Access context owns who may reach campaign-scoped materials and who holds global operational authority. It protects Campaign Record and Campaign Knowledge content through campaign membership and represents provider-independent Operator Grants without allowing operational authority to imply private campaign access.

## Ubiquitous Language

| Term                        | Meaning                                                                                  | Not this                                                         | Notes                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Authenticated Person        | A known product user identified by the authentication layer.                             | An anonymous public visitor.                                     | Authentication itself can be provided outside this context.                             |
| Campaign Membership         | The relationship that makes a person part of a campaign table.                           | Ownership of campaign content.                                   | Membership is the MVP access boundary.                                                  |
| Invited Table Member        | An authenticated person with campaign membership.                                        | Guest, public viewer, or uninvited user.                         | Can access Campaign Record and Campaign Knowledge materials through M005.               |
| Non-member                  | A person without campaign membership.                                                    | A member with limited role permissions.                          | M001 has no fine-grained roles.                                                         |
| Access Decision             | An allow or deny answer for a person, campaign, and requested material/action.           | The material itself.                                             | Campaign Record and Campaign Knowledge must respect this decision.                      |
| Campaign Material           | Campaign-scoped content protected by membership.                                         | Authentication credentials.                                      | Includes Campaign Record and Campaign Knowledge materials.                              |
| Operator Grant              | A durable global grant for allowance overrides and redacted operational/cost visibility. | Campaign membership, private-material access, or a billing plan. | Grant and revocation are explicit and audited.                                          |
| Operator Authority Decision | An allow or deny answer for a global operational action.                                 | A campaign-material Access Decision.                             | Consumes authenticated identity but remains independent from Better Auth roles/plugins. |

## Ownership

- Owns campaign membership records, the MVP access policy for campaign materials, and global Operator Grants.
- Owns the definition of `Invited Table Member` as an authorization concept.
- Does not own session records, raw audio, transcript content, campaign logs, Campaign Codex content, spell policy, or publication lifecycle.
- Does not own login/session authentication in M001; it consumes an authenticated subject identity from the application/authentication layer.

## Public Contracts

- Given an authenticated person and campaign, decide whether that person is an invited table member.
- Given an authenticated person, campaign, and requested campaign material/action, return an access decision.
- Support campaign-material discovery by allowing only Campaign Record and Campaign Knowledge materials visible to the authenticated member.
- Grant, revoke, and resolve global operator authority through core-owned contracts and audited administrative drivers.
- Keep operator authority separate from campaign-material access decisions.

## Open Language Questions

- Whether later invitation workflows, removed-player policy, ownership transfer, or billing seats should expand this context's language is deferred.
