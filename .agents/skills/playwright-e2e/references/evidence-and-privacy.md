# Evidence And Privacy

Use this reference when E2E work creates screenshots, logs, or readiness evidence.

## Evidence Rules

- Store durable readiness screenshots under the relevant `docs/work/<story>/evidence/` folder only when a task requires them.
- Keep screenshots sanitized: no raw transcript content, private campaign-log content, private URLs, raw audio keys, provider payloads, prompts, or secrets.
- Evidence-producing specs may be serial and may use stable data to make review artifacts repeatable.
- Non-evidence E2E should not write durable screenshots beyond Playwright failure artifacts.

## Privacy Assertions

For campaign-material surfaces, include leak checks for:

- `private/raw-audio`;
- `storageKey`;
- `downloadUrl`;
- `providerCorrelationId`;
- provider API key names;
- Better Auth secret names;
- raw-audio links or upload-token links.

## Real Provider Gates

Real-provider E2E must require explicit env gates and cost caps. `provider=mistral` means real Voxtral plus real Mistral Small 4, not STT-only.
