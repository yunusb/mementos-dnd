# US-021 Local MVP Readiness Contract

Date: 2026-06-20

## Purpose

This contract defines what must be proven before M001 can be called locally MVP-ready. It exists to prevent three failure modes:

- calling M001 complete from fake/static/demo evidence;
- processing private audio or paid providers without a scoped safety envelope;
- adding dead tests, scripts, or artifacts that are not used by the product-readiness path.

## Readiness Claim Boundary

If US-021 passes, M001 may claim:

> M001 is locally MVP-ready for the local Docker/OCI target: a fresh local stack can create a campaign/session, complete an accepted audio upload through the browser, retain the uploaded bytes privately, queue processing, show generated or failed material state, keep private materials access-controlled, provide durable desktop/mobile product-surface evidence, and pass a gated real-provider quality check within the accepted privacy and cost envelope.

US-021 must not claim:

- Hetzner deployment readiness;
- Cloudflare deployment readiness;
- production TLS, backups, object storage, queues, or operations;
- full six-hour recording quality unless the full recording is explicitly selected and passes;
- public sharing, private DM notes, fine-grained permissions, real-time collaboration, or published-record deletion.

## No Dead Artifacts Rule

Do not add committed tests, scripts, fixtures, or helper files unless they are directly used by one of these:

- an existing package validation command;
- a focused task command recorded in `TASKS.md`;
- Playwright/browser evidence for a named US-021 acceptance criterion;
- the gated real-provider quality check in `US021-T005`;
- final evidence aggregation in `US021-T006`.

One-off local commands should stay as command evidence, not committed scripts. Private or bulky artifacts stay in ignored local paths. A new automated test is justified only when it protects accepted behavior or a regression-prone readiness gate; otherwise use the existing validation command or manual review evidence.

## Primary User Flow

The main M001 local MVP flow is:

1. Authenticated table member starts from a fresh or empty local stack.
2. Member creates or selects a campaign and receives creator membership.
3. Member creates a session.
4. Member selects an approved audio file and starts upload through the browser.
5. The app sends the selected bytes, completes the upload, stores retained audio privately, and queues processing.
6. The member sees the terminal material state: generated review material, waiting/processing, or a recorded failure class.
7. Non-members and unauthenticated users cannot list or direct-link into private campaign/session material.

Terminal evidence must check both user-visible state and durable side effects. Reaching an upload screen, handoff state, or screenshot is not enough for this primary flow.

## Critical Browser Journeys

US021-T002, US021-T004A, and US021-T004 must cover these journeys through normal app navigation and direct links where access matters:

| Journey                          | Required states                                                                                                                                                                                                                   | Evidence                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Primary local MVP flow           | empty campaign list, create/select campaign, automatic creator membership, empty session list, create session, selected browser file, accepted upload, retained private bytes, queued processing, generated/failed material state | Terminal browser evidence or recorded blocker; desktop/mobile rendered evidence supports but does not replace terminal proof |
| First-run campaign/session start | empty campaign list, create/select campaign, automatic creator membership, empty session list, create session, upload-ready state                                                                                                 | Desktop and mobile rendered evidence without seeded campaign/session prerequisites                                           |
| Campaign workspace               | visible campaign context, membership/access context, session list, review/publication cues                                                                                                                                        | Desktop and mobile rendered evidence                                                                                         |
| Upload and retained audio state  | selected file, accepted upload, retained private bytes, rejected/invalid upload, no usable session yet                                                                                                                            | Browser evidence with durable side-effect checks or recorded blocker                                                         |
| Processing visibility            | waiting, transcribing, generating campaign log, failed, retry, deleted, abandoned                                                                                                                                                 | Browser evidence or recorded blocker                                                                                         |
| Draft transcript review          | transcript exists, search/correction/speaker-label support, empty/unavailable state                                                                                                                                               | Browser evidence or recorded blocker                                                                                         |
| Draft campaign-log review        | accepted MVP sections, saved draft, stale/conflict state, validation feedback                                                                                                                                                     | Browser evidence or recorded blocker                                                                                         |
| Publish/version history          | confirmation, latest official version, older version stability                                                                                                                                                                    | Browser evidence or recorded blocker                                                                                         |
| Correction path                  | correction draft from latest published record, corrected publication                                                                                                                                                              | Browser evidence or recorded blocker                                                                                         |
| Unpublished deletion             | confirmation, success, post-delete unavailable state                                                                                                                                                                              | Browser evidence or recorded blocker                                                                                         |
| Access denial                    | non-member, unauthenticated, listing, direct-link denial                                                                                                                                                                          | Browser evidence required                                                                                                    |

If a journey is missing or too broken to inspect, record it as a blocker. Do not replace it with copy-only documentation.

## Evidence Paths

Durable evidence belongs under `docs/work/M001-US-021/evidence/`.

Expected artifact names:

- `US021-T002-product-surface-audit.md`
- `US021-T002-desktop-<state>.png`
- `US021-T002-mobile-<state>.png`
- `US021-T004-playwright-evidence.md`
- `US021-T004A-desktop-start-flow.png`
- `US021-T004A-mobile-start-flow.png`
- `US021-T004-desktop-<journey>.png`
- `US021-T004-mobile-<journey>.png`
- `US021-T005-real-provider-quality.md`
- `US021-T006-final-readiness.md`

Screenshots must use sanitized/redacted material. If a screenshot would expose private campaign material, either use sanitized fixtures or record a redacted rendered alternative.

## Fixture Classes

### Browser/Product-Surface Fixtures

Allowed:

- seeded or sanitized campaigns, sessions, draft transcript segments, campaign-log sections, versions, correction drafts, and deletion states;
- fake/local providers for default browser validation;
- local test personas when identity state must be visible.

Not allowed:

- private transcript text;
- private campaign-log content;
- raw audio content;
- provider payloads;
- private URLs;
- secrets.

These fixtures prove product-surface behavior only. They do not prove real-provider quality.
They also do not prove the primary product-flow claim; that claim requires creating or selecting a campaign, creating a session, selecting and uploading a browser file, completing the upload, and checking terminal state plus durable side effects through the local app without seeded campaign/session prerequisites.

### Real-Provider Quality Fixture

US021-T005 should use the user-provided private session recording from the earlier M001 validation discussion without repeating the private URL in committed docs.

Approved default gate:

- select the first 120 seconds by timestamp, not by content;
- store the local excerpt only in an ignored private runtime path;
- process at most 120 seconds in the base run;
- cap cumulative processed audio for this Task at 3 minutes including retry;
- cap estimated provider spend for this Task at EUR 2.00 unless the user explicitly raises it;
- allow at most one retry per failed provider step and only when still under the cap;
- use Mistral Voxtral for transcription/diarization and Mistral Small 4 for `campaign_log.v1`;
- force or configure at least two transcript chunks when the existing local provider-capability configuration supports it, so reconstruction is exercised.

If the private recording is unavailable, access/consent is unclear, or the cap is insufficient, US021-T005 must stop and record a blocker. An owned/generated representative substitute may be proposed, but it cannot silently replace the private fixture or support a full-recording claim.

## Real-Provider Quality Gates

US021-T005 passes only if committed evidence can show, without private content:

- provider calls were explicitly gated and cost-capped;
- processed duration, chunk count, provider names, model names, status, and estimated cost were recorded;
- transcript segments were globally ordered and timestamped;
- reconstruction produced no duplicate or obvious missing boundary interval in committed metadata;
- diarization or speaker-label output was usable enough to support later table review, or the limitation was explicitly recorded;
- `campaign_log.v1` schema validation passed;
- the generated campaign log included the accepted M001 section set;
- failure classes and retries, if any, were recorded without provider payloads or private text.

Quality evidence may describe aggregate usefulness, structure, section presence, timestamps, counts, and failure classes. It must not include transcript excerpts, generated campaign-log prose, prompts, raw provider responses, raw audio, private URLs, or secrets.

## Initial Validation Substitution Ledger

| Substitution                                       | Real product path                                                                                                                                                           | Owner                                                                                                 | Allowed claim                                                                           |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Seeded/sanitized browser materials                 | Member-facing local app over persisted campaign materials produced by the first-run start flow, upload, processing, review, publication, correction, and deletion workflows | US021-T004A for start flow; US021-T004 and US021-T006 for repeatable browser evidence and final scope | Product-surface and access-state behavior only; not empty-local-stack readiness         |
| Fake/local providers in default browser validation | Gated local real-provider path with Voxtral, Mistral Small 4, worker, queue, storage, and usage/cost records                                                                | US021-T005                                                                                            | Browser journey readiness, not provider quality                                         |
| First 120 seconds of the private recording         | Full private long recording                                                                                                                                                 | US021-T005 and US021-T006                                                                             | Local MVP quality confidence beyond the 30-second smoke path; not full six-hour quality |
| Metadata-only provider evidence                    | Full private transcript, generated campaign log, prompts, and provider payloads inspected locally                                                                           | US021-T005 and US021-T006                                                                             | Privacy-safe readiness evidence only                                                    |

## Redaction Rules

Allowed in committed evidence:

- identifiers that are already test/sanitized IDs;
- duration, size, codec, chunk count, model, provider, status, retry count, estimated cost, token counts where available, timestamps, and failure class;
- screenshot artifacts with sanitized or redacted visible content;
- aggregate quality notes such as "all required sections present" or "speaker labels were present but unstable".

Forbidden in committed evidence:

- raw audio;
- transcript text;
- campaign-log content;
- prompts;
- provider requests or responses;
- private storage keys or URLs;
- Drive URLs or tokens;
- secrets, cookies, auth tokens, API keys, or session values;
- content-derived summaries of private campaign events.

## Stop Conditions

Stop the current Task and record a blocker when:

- a command would process private audio outside this contract;
- provider cost or duration would exceed the cap;
- evidence would require committing private content;
- browser audit finds more than three independent implementation tracks;
- a finding needs new product scope or architecture direction;
- cloud deployment work becomes necessary to continue.

## Final M001 Completion Wording

US021-T006 may mark M001 complete only if evidence supports this exact boundary:

> M001 is complete for the local MVP target. It is not a cloud deployment, production operations, full six-hour quality, public sharing, private DM notes, fine-grained permissions, or published-record deletion claim.

If any US-021 gate fails or remains incomplete, M001 stays open and `docs/STATE.md` must name the next blocker or Task.
