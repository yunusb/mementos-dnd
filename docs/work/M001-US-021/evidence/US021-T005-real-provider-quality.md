# US021-T005 Real-Provider Quality

## Status

Passed for the accepted 120-second local real-provider gate on 2026-06-20.

The approved Drive recording was downloaded to ignored local private storage. A bounded 120-second excerpt was created locally and used for the gated real-provider run. No raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, Drive URLs, secrets, cookies, or auth tokens are committed in this evidence.

This evidence does not claim full-recording quality.

## Fixture Handling

Committed metadata only:

| Field                               | Value                                      |
| ----------------------------------- | ------------------------------------------ |
| Source fixture class                | User-approved private Drive recording      |
| Source recording duration           | 18,201.47 seconds                          |
| Source recording container/codec    | MP4/M4A container, AAC audio               |
| Bounded excerpt duration            | 120.00 seconds                             |
| Bounded excerpt size                | 1.4 MB                                     |
| Excerpt storage                     | Ignored local private path under `.local/` |
| Provider-facing audio filter        | `loudnorm=I=-18:LRA=11:TP=-1.5`            |
| Base processed duration cap         | 3 minutes                                  |
| Provider spend cap used for command | EUR 2 transcription, EUR 2 summary         |

The excerpt was created with local `ffmpeg` before the provider run. The original full recording and excerpt remain outside git.

## Runtime Gate

The gated command used:

- explicit fixture consent and handling gates;
- isolated app/Postgres ports to avoid the running dev stack;
- local Docker/OCI app and worker images;
- Postgres queue and private local storage;
- Better Auth-backed local app runtime;
- Mistral Voxtral transcription and Mistral Small 4 summary gates;
- forced 60-second request windows with 5-second overlap to exercise chunking/reconstruction;
- provider-facing ffmpeg loudness normalization;
- content logging disabled.

## Failure And Fix

The first run failed before campaign-log generation:

- worker claimed the seeded job;
- three Voxtral audio chunks were recorded as completed;
- transcription then failed with redacted `provider_failure` metadata;
- no campaign-log attempt was reached.

Technical findings:

- the bounded excerpt was very quiet, around `-49.5 dB RMS`;
- generated `.wav` chunk artifacts were submitted to Voxtral using the original upload filename and `audio/mp4` MIME type;
- the chunker had no way to apply provider-facing normalization and still attempted stream copy first.

Fixes:

- explicit real-provider chunk-policy runtime config was added;
- chunk artifact uploads now use artifact filenames and MIME types, for example `.wav` chunks are submitted as `audio/wav`;
- the ffmpeg chunker now supports a configured audio filter and forces re-encoding when a filter is set;
- the gated runner defaults to `loudnorm=I=-18:LRA=11:TP=-1.5` for the real fixture gate.
- the normal `dev:mistral` and `compose:mistral` startup helpers now inherit the same 60-second chunking and loudness-normalization defaults unless explicitly overridden.

## Passed Result

Observed redacted worker evidence from the fixed run:

| Check                                    | Result    |
| ---------------------------------------- | --------- |
| Worker claimed seeded job                | Yes       |
| Queue outcome                            | Completed |
| Draft transcript segment count           | 44        |
| Draft campaign-log section count         | 9         |
| Audio chunk count                        | 3         |
| Completed audio chunk attempts           | 3         |
| Processed audio minutes                  | 2.15      |
| Transcription estimated cost minor units | 3         |
| Transcription correlation ID present     | Yes       |
| Campaign-log attempts                    | 2         |
| Completed campaign-log attempt present   | Yes       |
| Summary input tokens                     | 2382      |
| Summary output tokens                    | 3752      |
| Summary estimated cost minor units       | 1         |
| Summary correlation ID present           | Yes       |
| Queue attempt count                      | 1         |
| Operational record count                 | 3         |
| Browser access E2E                       | Passed    |
| Isolated Compose cleanup                 | Done      |

The browser E2E verified that a member can view the generated draft transcript and draft campaign log, and that non-member and unauthenticated direct/listing paths do not expose private generated materials.

## Validation

- Red: `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts -t "explicit Mistral chunk policy"` failed before implementation because runtime config ignored explicit chunk policy.
- Green: same command passed after adding runtime chunk policy/provider-capability parsing and wiring.
- Red: `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts -t "chunks long audio"` failed because chunk artifact uploads used the original filename and `audio/mp4` MIME type.
- Green: same command passed after chunk artifact filename/MIME mapping.
- Red: `npm run test:integration -- src/lib/server/modules/us020-ffmpeg-audio-chunker.integration.spec.ts -t "configured audio filter"` failed because configured filtering still used stream copy.
- Green: same command passed after filtered chunks forced re-encoding.
- Red: `npm run test:unit -- src/lib/server/runtime-env-script.spec.js` failed because the normal Mistral local stack helper did not set provider-safe chunking/normalization defaults.
- Green: same command passed after the helper defaulted Mistral local stack startup to the same provider-safe defaults as the gated runner.
- `npm run test:integration -- src/lib/server/modules/us020-mistral-voxtral-transcription.integration.spec.ts src/lib/server/modules/us020-ffmpeg-audio-chunker.integration.spec.ts`: passed, 6 tests.
- `npm run test:unit -- src/lib/server/runtime-target-config.spec.ts`: passed, 10 tests.
- `npm run test:unit -- src/lib/server/runtime-env-script.spec.js`: passed, 1 test.
- `npm run check`: passed.
- `npm run lint`: passed.
- `npm run check:boundaries`: passed.
- `npm run validate:cdlc`: passed.
- `node --check scripts/us020-real-provider-e2e.mjs && node --check scripts/runtime-env.mjs`: passed.
- `npm run test:e2e:local -- --reporter=line`: passed, 35 tests and 1 gated real-provider test skipped; isolated E2E Compose project and volume were removed.
- Gated `npm run test:e2e:real-provider` with the approved 120-second private excerpt and isolated ports: passed, including provider worker evidence and browser access E2E.
- Redaction scan on committed evidence: passed; no raw audio, transcript text, campaign-log content, prompts, provider payloads, private URLs, Drive URLs, secrets, cookies, or auth tokens were recorded.

## Review

Implementation and validation review passed on 2026-06-20. The fix stays within runtime configuration, worker wiring, driven provider adapters, stack-helper defaults, tests, and metadata-only evidence. The bounded 120-second provider gate is release-proven for this Task's scope. Full-recording quality and final product-surface readiness remain unclaimed.

## Result

US021-T005 passes for the accepted local real-provider quality gate. Full-recording quality remains unclaimed.

## Next Action

Run `US021-T005A`, the final product-surface review against `docs/DESIGN.md`, the US-021 story design, and the durable evidence packet before final M001 readiness is recorded.
