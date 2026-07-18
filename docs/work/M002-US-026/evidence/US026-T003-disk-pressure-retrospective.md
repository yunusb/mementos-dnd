# US026-T003 Disk-Pressure Incident Retrospective

## Retrospective Report

**Work reviewed:** `US026-T003` existing-database/private-storage rehearsal and live local migration.

**Intended outcome:** Clone the current local database and private-storage volume, prove migration/backfill/cleanup/replay safely, then repeat the reviewed sequence against the live local stack with verified recovery points.

**Actual outcome:** The isolated clone rehearsal completed successfully. During the subsequent live maintenance preflight, Docker returned filesystem I/O errors before the live backup or any live migration/cleanup mutation ran. The host data volume had reached 100% usage after the additional clone and container builds. Docker Desktop then required a full process-level restart. After disposable cache and clone resources were removed, the live volumes restarted intact; the database and storage backup completed; migration/backfill/dry-run/execute/replay passed; and the stack returned to service. No private content was inspected, no provider ran, and no data was lost.

**User impact:** The local app was unavailable during the controlled maintenance and Docker recovery window. The database and private-storage volumes remained intact. The diagnosed rejected multipart artifact was removed only after backup and reviewed dry-run gates passed.

**What worked:**

- The command failed closed on the first I/O error, before live backup completion, migration, backfill, or cleanup.
- The isolated clone had already proved PostgreSQL restore, migrations `0020`–`0027`, reliable/ambiguous backfill, dry-run/execute/replay, rollback-binary forwarding, and retained-audio hash integrity.
- Metadata-only checks located disk pressure without reading campaign material, credentials, filenames, or provider payloads.
- Clearing a disposable npm cache restored 7 GiB of host headroom; a full Docker Desktop restart recovered the VM without resetting `Docker.raw` or named volumes.
- The post-recovery live backup and private-storage snapshot were verified before mutation, and the final stack passed database, storage, HTTP, and worker-health checks.

**What did not work:**

- The operational sequence did not check host free space before duplicating a 611 MB private-storage volume and producing multiple container images.
- A successful Docker build was treated as sufficient artifact evidence. Under disk pressure, the final worker image contained a zero-byte `build-worker/worker-entry.js`, so the worker exited successfully and silently.
- The first Docker Desktop quit left the host backend running without its VM. A bounded socket probe and then a full process-level restart were required.

**Lessons learned:**

- Backup readiness includes destination capacity and container-runtime capacity, not only database connectivity and restore tooling.
- Existing-shaped rehearsals should record aggregate source size before cloning and reserve explicit headroom for the clone, database dump, image layers, and recovery operations.
- Container success must verify the promised runtime artifact and process state. Exit code 0 is not enough for a long-running worker.
- I/O errors during backup or image export are stop conditions. Recovery must complete before retrying any data mutation.

**Follow-up actions:**

- High, implementation: add a Dockerfile assertion that the built worker entrypoint is non-empty before the final worker image can succeed.
- High, operations docs: add disk-capacity, verified dump, aggregate storage snapshot/fingerprint, and post-deploy worker-liveness gates to the US-026 rollout guide.
- Medium, handoff: preserve the incident, remediation, live migration outcome, and remaining host-capacity risk in `docs/STATE.md` and `docs/work/M002/TASKS.md`.
- Low, future container operations: prefer one disposable rehearsal image and remove clone resources before building final runtime images when host capacity is constrained.

**Docs to update:** `docs/work/M002-US-026/ROLLBACK_AND_FORWARD_REPAIR.md`, `docs/work/M002/TASKS.md`, and `docs/STATE.md`.

**Recommended next skill:** `handoff-writer` after implementation and release-risk review pass.
