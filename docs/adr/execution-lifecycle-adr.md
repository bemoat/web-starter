# ADR — Execution Lifecycle: forward-only pre-publish review

Status: Founder-selected design for the Issue #70 cutover Work Order; `PR_FIRST_FINAL_HEAD` remains operative. General `MANDATORY_PRE_PUBLISH` activation is deferred until a separately authorized real Native Pilot and explicit Founder decision. Decision owner: Founder. Source issue: #70. This ADR records WHY only and grants no task, Source, Host, Git, or metadata effects.
Related normative lifecycle proposal: [execution-lifecycle.md](../specs/execution-lifecycle.md). This ADR records WHY and rollout conditions, not operative procedural HOW. Merging this ADR alone grants no task or Host authority.

## Context
The current PR-first workflow provides exact-final-head CI and independent final-HEAD review, but repeated Writer/Reviewer/CI handoffs can delay bounded correction and create excess ChatGPT coordination. A pre-PR local Reviewer may catch issues earlier, yet positive Host capability, immutable candidate diff, current-base integration and Reviewer independence are not established by policy text or CI alone. #76 already owns AC/DoD/proof/receipt semantics.

## Decision — forward-only, task-gated candidate proof
Use an exact task-selected mode. `PRE_PUBLISH_CANDIDATE_PILOT` permits a separately Founder-authorized trial; `MANDATORY_PRE_PUBLISH` applies to new Source tasks only after a later Founder activation. Existing and explicitly legacy-authorized work stays `PR_FIRST_FINAL_HEAD`, with no automatic fallback from a candidate mode. For candidate tasks, a committed Hn is inspected by a genuinely distinct Native Reviewer; Root independently establishes provenance; the Writer supplies a single-use structured proof to the existing admission Guard through stdin before first publish or each later ordinary push. Continue with exact-H CI, independent final-head review, current-base integration proof, Founder-only merge and separately authorized checkout release. The checkpoints describe transitions, not an engine, hook, worktree, status service, or new approval layer.

## Considered alternatives
1. Existing PR-first for every task: safe and already operative; retained for current tasks and the implementation cutover. It is not an automatic fallback for future tasks that select candidate review.
2. Universal immediate pre-PR on Codex + Cursor: rejected for initial rollout because Cursor's operative Reviewer is final-PR-HEAD and Host-native local full diff / read-only guarantees are unproved. Requires separate cross-Host Founder approval and dogfood.
3. Hardcoded multi-agent workflow engine, pre-PR CI, fixed retry counts or extra approvals: rejected for state complexity, duplication and safety risk without demonstrated value.
4. Forward-only, task-gated candidate review (selected): allows measured Codex Pilot before any general mode activation. Missing capability or evidence must honestly HOLD/STOP. General activation and any Cursor adoption require later Founder decisions.

## Key tradeoffs and consequences
- Earlier candidate review can reduce rework, but does not replace current final-HEAD review, App15368 check or current-base proof. Equivalent review evidence may be reused only by exact B/G/H + full effective diff/inputs identity, not by confidence.
- Protected dev uses non-strict required-check integration freshness; exact-H green can become stale after B moves. Withdraw readiness until current-base integration evidence.
- Reviewer runs under actual Host permissions; workspace-write is not enforced read-only. Require distinct identity, no-mutation before/after evidence, and no unauthorized metadata writes.
- AC/DoD and Reviewer-owned Issue receipt details remain canonical in the merged reviewer-acceptance.md and task-specific Founder grant. This ADR and the lifecycle Spec must not duplicate per-AC rulebooks.
- More concise native coordination is a hypothesis; measure real native timing/context only when observed, else NOT_MEASURED. Do not claim shared ChatGPT/Codex quotas.
- The Guard checks structured fields and live Git identities, but a `ROOT_PROVENANCE_VERIFIED` scalar is not cryptographic authentication. Root establishes Reviewer identity and provenance in-session before authorizing each command. Direct `git push` remains technically possible outside this procedural Guard; this is not OS- or server-level enforcement.

## Adoption / rollback decision points
1. Phase 1: independent design review -> Dispatcher exact three-path docs-only Work Order -> separate Founder Source grant -> ordinary guarded PR/CI/independent review/Founder merge, **only after #76 local postmerge release PASS**. Result remains PROPOSED/NON-OPERATIVE.
2. This separately approved exact-path Source delivery preserves WHAT/WHY/HOW ownership: Spec, ADR, bounded Executor L1, existing Review/Delivery L2 and Git Delivery Guard. Its own implementation PR remains in the legacy PR-first mode. The merged Source proves only observable implementation and delivery criteria; it does not activate Mandatory mode.
3. Only a safe, separately approved Codex real-native pilot with B/G/H local Reviewer visibility, actual correction/equivalence, PR automatic CI, base-drift refusal, full adopted AC receipt, negative Host/WIP refusal and applicable exact-M/postmerge readbacks can establish operational acceptance. Otherwise mark NOT_VERIFIED.
4. A separately Founder-authorized Pilot precedes general activation. On unavailable/unsafe candidate capability, fail closed. There is no fallback from a task-selected candidate mode. Rollback or an exception requires a new Founder-controlled decision and exact scope; a Markdown relabel is not a policy rollback.

## Supersession
Only a versioned Founder decision and separately authorized Source changes may supersede the selected mode, default Host scope, receipt policy or safety invariants. Historical Issue #70/#76 receipts remain immutable evidence.
