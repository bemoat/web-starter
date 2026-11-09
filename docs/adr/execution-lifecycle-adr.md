# ADR — Execution Lifecycle V2: gated Codex candidate review

Status: PROPOSED / NON-OPERATIVE / TASK-GATED CODEX PILOT DESIGN (NOT GENERAL ROLLOUT). Proposal date: 2026-11-08. Decision owner: Founder. Source issue: #70. This ADR records rationale only; any Founder adoption/effects authority must come from an exact current decision and separately approved Work Order. This ADR grants none.
Related normative lifecycle proposal: [execution-lifecycle.md](../specs/execution-lifecycle.md). This ADR records WHY and rollout conditions, not operative procedural HOW. Merging this ADR alone grants no task or Host authority.

## Context
The current PR-first workflow provides exact-final-head CI and independent final-HEAD review, but repeated Writer/Reviewer/CI handoffs can delay bounded correction and create excess ChatGPT coordination. A pre-PR local Reviewer may catch issues earlier, yet positive Host capability, immutable candidate diff, current-base integration and Reviewer independence are not established by policy text or CI alone. #76 already owns AC/DoD/proof/receipt semantics.

## Decision proposed — task-gated Codex pilot
Prefer a **Codex-native, capability-gated** locally committed Writer <-> distinct Reviewer candidate loop before PR creation, followed by guarded publish, existing automatic PR CI, verified immutable-final-head review/equivalence, current-base integration proof, Founder-only merge and issue-scoped exact-M/release. Preserve a PR-first fallback **only if separately authorized by the exact task Work Order**. The six stages are logical checkpoints with one same-Writer evidence-driven correction loop; no new orchestration engine, hook, worktree, status service or mandatory additional approval.

## Considered alternatives
1. Existing PR-first for every task: safe and already operative; rejected as the sole long-term design because early correction and token efficiency may suffer. **Retained** as a valid authorized fallback and Cursor route.
2. Universal immediate pre-PR on Codex + Cursor: rejected for initial rollout because Cursor's operative Reviewer is final-PR-HEAD and Host-native local full diff / read-only guarantees are unproved. Requires separate cross-Host Founder approval and dogfood.
3. Hardcoded multi-agent workflow engine, pre-PR CI, fixed retry counts or extra approvals: rejected for state complexity, duplication and safety risk without demonstrated value.
4. Codex-only gated pilot (selected proposal): less change, reversible per task, but unavailable Host capability or missing evidence must honestly HOLD/STOP instead of fabricating pre-PR success.

## Key tradeoffs and consequences
- Earlier candidate review can reduce rework, but does not replace current final-HEAD review, App15368 check or current-base proof. Equivalent review evidence may be reused only by exact B/G/H + full effective diff/inputs identity, not by confidence.
- Protected dev uses non-strict required-check integration freshness; exact-H green can become stale after B moves. Withdraw readiness until current-base integration evidence.
- Reviewer runs under actual Host permissions; workspace-write is not enforced read-only. Require distinct identity, no-mutation before/after evidence, and no unauthorized metadata writes.
- AC/DoD and Reviewer-owned Issue receipt details remain canonical in the merged reviewer-acceptance.md and task-specific Founder grant. This ADR and the lifecycle Spec must not duplicate per-AC rulebooks.
- More concise native coordination is a hypothesis; measure real native timing/context only when observed, else NOT_MEASURED. Do not claim shared ChatGPT/Codex quotas.

## Adoption / rollback decision points
1. Phase 1: independent design review -> Dispatcher exact three-path docs-only Work Order -> separate Founder Source grant -> ordinary guarded PR/CI/independent review/Founder merge, **only after #76 local postmerge release PASS**. Result remains PROPOSED/NON-OPERATIVE.
2. Founder V2 adoption requires a separately approved exact-path Phase-2 Source delivery that preserves WHAT/WHY/HOW ownership: Spec in `docs/specs/`, ADR in `docs/adr/`, bounded safety/routing in Executor L1, and six triggered activity procedures under `docs/engineering/executor/`. Before each real pilot, verify AGENTS/Root safety, Executor limits, Git Delivery guard, Reviewer, Dispatcher handoff, Cursor final-HEAD policy, and existing contract tests. The historic five-path estimate grants no additional Source scope; only a separate Founder-approved real Native pilot establishes operational proof.
3. Only a safe, separately approved Codex real-native pilot with B/G/H local Reviewer visibility, actual correction/equivalence, PR automatic CI, base-drift refusal, full adopted AC receipt, negative Host/WIP refusal and applicable exact-M/postmerge readbacks can establish operational acceptance. Otherwise mark NOT_VERIFIED.
4. On unavailable/unsafe local mode, fail closed; an explicitly authorized PR-first fallback may be used without claiming PRE_PR_REVIEW_PASS. Rollback/change of the operative policy requires its own Founder-controlled compatibility/revert decision; a Markdown re-label is not a policy rollback.

## Supersession
Only a versioned Founder decision and separately authorized Source changes may supersede the selected mode, default Host scope, receipt policy or safety invariants. Historical Issue #70/#76 receipts remain immutable evidence.
