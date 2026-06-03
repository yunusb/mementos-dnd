# Campaign Record Context

## Purpose

The Campaign Record context owns the language for preserving DnD session memory as reviewed, versioned records shared by a table. It depends on Membership and Access for campaign membership and authorization decisions, and on Session Processing for asynchronous transcription and campaign-log generation.

## Ubiquitous Language

| Term | Meaning | Not this | Notes |
|---|---|---|---|
| Campaign | A shared DnD game space containing sessions and campaign memory. | A generic project workspace. | Long-term home for the table's record. |
| Table | The group of people participating in a campaign. | A database table. | Includes DM and players. |
| Invited Table Member | A person Membership and Access authorizes as a campaign member. | Public anonymous viewer. | Used as the M001 actor for Campaign Record workflows. |
| Session | One played DnD meeting that may have an audio recording, transcript, and published record. | A login session. | Can be several hours long. |
| Raw Audio | The original uploaded session recording. | Transcript or campaign log. | Retained by default in MVP for audit, correction, and reprocessing. |
| Transcript | Text generated from session audio. | The final recap. | Supports search, correction, and campaign-log generation. |
| Transcript Snapshot | Stable transcript state linked to a published version as supporting material. | Raw audio or mutable draft transcript. | Keeps historical published context stable. |
| Campaign Log | Structured memory of what happened in a session. | Raw transcript. | Primary player-facing artifact. |
| Draft | AI-generated or collaboratively edited content not yet canonical for the table. | Published version. | Can change before publication. |
| Draft Revision | One saved state of a draft campaign log. | Published version. | Used for sequential editing history and stale-save detection. |
| Latest Saved Draft | The current draft revision that publication would snapshot. | Unsaved editor text. | Save commands must be based on this revision to avoid conflicts. |
| Published Session Record | Reviewed session memory visible to the table as an official version. | Mutable draft or raw AI output. | Canonical shared record for the session. |
| Version | A stable snapshot of a session record. | The mutable draft. | Includes campaign-log snapshot and supporting transcript snapshot/reference, not raw audio. |
| Sequential Editing | Shared editing where changes are saved over time with version history, without true simultaneous real-time collaboration. | Live cursors or Google Docs-level collaboration. | MVP collaboration model. |
| Vocabulary Hints | A lightweight optional campaign-level list of important names and terms used to help transcription and summaries. | Full glossary management, session-specific hints, or a DnD rules database. | MVP support for names, places, NPCs, factions, homebrew terms, items, spells, and player names. |
| Campaign Glossary | A later managed knowledge feature for campaign-specific vocabulary. | MVP vocabulary hints. | Deferred until after the first transcription-focused iteration. |
| Primary Language | The main spoken language expected in a campaign or session. | Full multilingual support. | French is the expected first primary language. |
| DnD Vocabulary | English or official DnD terms used inside play. | General bilingual conversation. | Spell names and official locations may be English inside French sessions and can be included in vocabulary hints. |
| Speaker Label | A best-effort name or placeholder attached to transcript segments. | Guaranteed voice identification. | May start as `Speaker 1` and be mapped to a player during review. |
| Voice Sample | A player-provided recording used to help recognize that player's voice. | Required player profile data. | Possible later feature due to consent, privacy, and data-handling concerns. |

## Open Language Questions

- Should `DM / Session Owner` remain a distinct domain actor if every invited table member can publish?
- Is `Published Session Record` the best term, or should the product use a simpler user-facing term such as `Session Record`?
