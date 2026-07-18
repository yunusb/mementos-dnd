# US027-T002 Implementation And Real-Provider Review

## Verdict

**Pass.** No unresolved Critical, High, or Medium finding remains. The deterministic/default-off harness and one authorized €0.02 real-provider worker execution prove the accepted T002 pipeline. The post-run image-cleanup finding was corrected, regression-tested, and verified against Docker without a second paid call.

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

### Medium — Resolved: project-scoped images were retained

The paid run removed its isolated containers, volumes, and network but left the two per-process app/worker image tags. That contradicted the mandatory resource-cleanup contract and was significant because the local Docker volume is capacity-sensitive. Both tags were removed immediately. A failing focused test established the required `--rmi local` and image-absence contract; the runner now applies it and a fake-only throwaway Compose build/down proved the exact Docker behavior. Final inventory is empty.

### Low — Pre-existing inactive esbuild advisory chain

`npm audit --omit=dev` reports four Moderate package advisories along the existing `better-auth -> drizzle-kit -> @esbuild-kit -> esbuild@0.18.20` chain. The advisory concerns an exposed esbuild development server; neither the production app nor worker starts that server, and this Task changes no dependency. This is a Low runtime-relevance repository follow-up, not a T002 release blocker. A dependency-owner Task should remove or upgrade the transitive chain without using an unreviewed audit downgrade.

## Review Notes

- The old real-fixture harness seeded a queue job directly and therefore could not prove the M002 allowance transaction. T002 now seeds through `activateRetainedAudioProcessing`, which atomically owns reservation, activation, status, queue work, and replay.
- Provider caps are rounded independently to persisted minor-unit exposure before cumulative authorization, eliminating the fractional €0.017/ledger €0.02 mismatch.
- The harness overrides normal-stack ports and auth state with isolated values, uses a per-process Compose project, and never stops or mutates the running developer containers.
- Maximum queue attempts is one. A paid failure cannot silently issue a second worker attempt; provider-internal repair remains bounded by the summary spend cap.
- Completed audio dispatch is recognized by completed source status even when Voxtral omits response correlation. Absence is reported, never replaced with a client request ID.
- Durable assertions compare allowance usage to provider attempts rather than to upload count, file size, or raw fixture duration.
- Evidence includes no stable private URL, fixture path, storage key, credential, content, or raw provider payload.
- The paid job completed one queue attempt, reached `ready_for_review`, reconciled one usage row per processing step, preserved 1,469,262 retained bytes, and was idle on replay.
- Three real audio chunks produced three attempts and 129 overlap-inclusive processed seconds. Voxtral correlation remained explicitly absent; Mistral Small returned correlation plus complete token counts.
- Persisted minor-unit exposure was €0.01 per provider step and €0.02 cumulative, exactly matching the T002 ceiling.

## Validation Verdict

T002 is Complete for its accepted local scope. Full coverage passes 328 tests at 86.46% statements, 77.02% branches, 88.57% functions, and 86.61% lines; full integration passes 312 tests with 10 intentional/environment-gated skips. Typecheck, lint, boundaries, CDLC, app/worker builds, Docker images, ffmpeg, sanitized container smoke, Compose config, default skip, paid pipeline, privacy checks, cleanup regression, and final resource inventory pass. The [real worker-pipeline evidence](US027-T002-real-worker-pipeline-evidence.md) records the metadata-only terminal result. Browser/auth/access and final M002 surface/release proof remain owned by `US027-T003`.
