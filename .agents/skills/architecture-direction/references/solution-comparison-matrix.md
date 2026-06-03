# Solution Comparison Matrix

Use this reference when architecture work has more than one credible path. The goal is not to create ceremony; it is to force comparable options before accepting a direction.

## When to Use

Use a matrix for non-trivial choices involving:

- application stack, framework, runtime, or deployment model;
- cloud provider, PaaS, serverless, VPS, containers, or edge runtime;
- database, storage, queue, search, cache, or migration strategy;
- auth, billing, identity, tenant, or authorization model;
- external provider, AI provider, webhook, batch, or integration strategy;
- cost-sensitive or operations-sensitive decisions;
- irreversible, expensive-to-reverse, security-sensitive, or cross-team decisions.

Skip the matrix for small local implementation details, naming, or choices with one obviously dominant option and low reversal cost.

## Build Options From Answers

Construct options from accepted answers and constraints:

1. List the stable product/domain forces.
2. List hard constraints and non-goals.
3. List unresolved technical forces.
4. Create 2-3 realistic options that each satisfy the hard constraints.
5. Include one conservative/simple option when possible.
6. Include one future-scalable or operationally stronger option when credible.
7. Reject strawman options; alternatives must be genuinely viable.

## Default Matrix

Use only the dimensions that matter. Prefer `Low / Medium / High` or short prose over fake precision.

| Option | Product fit | Cost | Delivery effort | Ops burden | Reliability | Security/privacy | Reversibility | Vendor lock-in | Validation needed | Main risk |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| A |  |  |  |  |  |  |  |  |  |  |
| B |  |  |  |  |  |  |  |  |  |  |
| C |  |  |  |  |  |  |  |  |  |  |

## Common Dimensions

- **Product fit:** Does it directly support the accepted Milestone and actors?
- **Cost:** Fixed baseline, variable usage cost, and cost guardrails.
- **Delivery effort:** Implementation complexity and time-to-first-validation.
- **Ops burden:** Deployment, upgrades, backups, monitoring, incident response.
- **Reliability:** Failure isolation, retry model, durability, recovery.
- **Security/privacy:** Secret handling, data exposure, tenant isolation, auditability.
- **Performance/scalability:** Expected load, bottlenecks, scaling path.
- **Reversibility:** Migration effort if the choice is wrong.
- **Vendor lock-in:** API/runtime/data coupling to one provider.
- **Team familiarity:** Does the team already know the tooling?
- **Validation needed:** Spike, benchmark, prototype, cost check, security review, or test.

## Recommendation Format

After the matrix, state:

- which option wins now;
- why it wins under current constraints;
- what it excludes or defers;
- what evidence would change the decision;
- whether the decision is guidance, constraint, ADR candidate, or accepted ADR.

## Cost Accuracy

When giving concrete current prices, verify official pricing sources first. If browsing is unavailable, label cost statements as estimates or relative comparisons instead of precise claims.
