# US027-T002 Deterministic Implementation Review

## Verdict

**Conditional Pass for deterministic/default-off preparation.** No unresolved Critical, High, or Medium finding exists in the implemented harness. `US027-T002` is not Complete: its release-advanced claim still requires the separately authorized €0.02 real-provider execution, metadata/privacy review, and isolated resource cleanup.

## Scope Reviewed

- cumulative paid gate and default skip;
- isolated Compose app/worker/PostgreSQL/private-storage topology;
- fixture verification and private retained-audio seed;
- Better Auth identity, membership, campaign/session, and atomic allowance activation;
- worker/ffmpeg/provider path and exact-once terminal assertions;
- source-faithful absent Voxtral correlation;
- evidence redaction and resource cleanup;
- focused tests, typecheck, lint, build, container, and dependency-audit signals.

## Findings

### Critical / High / Medium

None.

### Low — Pre-existing inactive esbuild advisory chain

`npm audit --omit=dev` reports four Moderate package advisories along the existing `better-auth -> drizzle-kit -> @esbuild-kit -> esbuild@0.18.20` chain. The advisory concerns an exposed esbuild development server; neither the production app nor worker starts that server, and this Task changes no dependency. This is a Low runtime-relevance repository follow-up, not a T002 release blocker. A dependency-owner Task should remove or upgrade the transitive chain without using an unreviewed audit downgrade.

### Required paid evidence remains absent

No T002 provider call or private fixture inspection ran. This is an intentional authorization boundary, not a passed release assertion. The Task remains Planned until the accepted gate succeeds.

## Review Notes

- The old real-fixture harness seeded a queue job directly and therefore could not prove the M002 allowance transaction. T002 now seeds through `activateRetainedAudioProcessing`, which atomically owns reservation, activation, status, queue work, and replay.
- Provider caps are rounded independently to persisted minor-unit exposure before cumulative authorization, eliminating the fractional €0.017/ledger €0.02 mismatch.
- The harness overrides normal-stack ports and auth state with isolated values, uses a per-process Compose project, and never stops or mutates the running developer containers.
- Maximum queue attempts is one. A paid failure cannot silently issue a second worker attempt; provider-internal repair remains bounded by the summary spend cap.
- Completed audio dispatch is recognized by completed source status even when Voxtral omits response correlation. Absence is reported, never replaced with a client request ID.
- Durable assertions compare allowance usage to provider attempts rather than to upload count, file size, or raw fixture duration.
- Evidence includes no stable private URL, fixture path, storage key, credential, content, or raw provider payload.

## Validation Verdict

The deterministic evidence is sufficient to request the paid T002 gate. Full coverage passes 328 tests at 86.46% statements, 77.02% branches, 88.57% functions, and 86.61% lines; full integration passes 312 tests with 10 intentional/environment-gated skips. Typecheck, lint, boundaries, CDLC, app/worker builds, Docker images, ffmpeg, sanitized container smoke, Compose config, default skip, and diff hygiene pass. A Complete verdict requires one fresh authorized run that proves real chunking/transcription/generation, exact-once reconciliation, terminal state, privacy, and cleanup within the €0.02 cumulative cap.
