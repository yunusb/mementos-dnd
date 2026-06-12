# Review Contract

Use this for all reviews.

## Severity

- `Critical` - unsafe to continue: broken acceptance criteria, security/privacy risk, irreversible side effect, major architecture/design violation, or unvalidated high-risk behavior.
- `High` - likely to fail or cause rework: missing important validation, unclear ownership, scope mismatch, unresolved product/design/technical decision.
- `Medium` - should be addressed soon: maintainability issue, documentation gap, edge case, weak UX, weak test coverage, terminology drift.
- `Low` - polish: naming, minor consistency, small docs cleanup.

Every finding needs:

- evidence;
- impact;
- recommendation;
- owner skill or workflow.

## Verdicts

- `Pass` - no blocking findings.
- `Pass with follow-ups` - work can continue, but follow-ups should be recorded.
- `Blocked` - do not continue until findings are addressed or explicitly accepted as risk.

