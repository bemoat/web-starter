# ADR — Execution Lifecycle: forward-only pre-publish review

Status: Founder-directed policy cutover for Issue #70. Founder merge of PR #100 activates `MANDATORY_PRE_PUBLISH` for newly approved NORMAL Source Work Orders. The Founder supersedes the former Native Pilot activation prerequisite without claiming Native Pilot success. `NATIVE_BEHAVIOR=NOT_VERIFIED` until actual Native evidence exists. Decision owner: Founder. This ADR records WHY only and grants no task, Source, Host, Git, or metadata effects.
Related normative lifecycle contract: [execution-lifecycle.md](../specs/execution-lifecycle.md). This ADR records WHY and rollout conditions, not operative procedural HOW. Merging this ADR alone grants no task or Host authority.

## Context
The current PR-first workflow provides exact-final-head CI and independent final-HEAD review, but repeated Writer/Reviewer/CI handoffs can delay bounded correction and create excess ChatGPT coordination. A pre-PR local Reviewer may catch issues earlier, yet positive Host capability, immutable candidate diff, current-base integration and Reviewer independence are not established by policy text or CI alone. #76 already owns AC/DoD/proof/receipt semantics.

## Superseding Founder decision — 2026-11-12

The Founder selects mandatory candidate review for every NORMAL Source Work Order newly approved after Founder merge of PR #100. Requiring the Writer to test and correct changes before a distinct Reviewer checks committed Hn makes review a prerequisite for guarded delivery. Dispatcher must prepare an explicit `MANDATORY_PRE_PUBLISH` selection and Root must verify it. Missing or conflicting selection means HOLD/STOP; legacy or pilot mode cannot be selected to avoid review.

The Founder removes Native Pilot completion as an activation prerequisite. This is a policy decision, not evidence that a Pilot passed. Required Candidate Review evidence must still be observable before Publish/Push; unavailable evidence means STOP without PR-first fallback. `NATIVE_BEHAVIOR=NOT_VERIFIED` until actual Native evidence exists.

Work Orders explicitly approved before activation keep their approved modes. Existing PRs, consumed grants, historical STOPs and acceptance evidence are not migrated. Git Flow, the existing Guard and proof schema, Host admission, exclusive Writer ownership, WIP and data isolation, exact-head CI, independent final-head review, current-base integration and Founder-only merge remain intact. `HARNESS_RECOVERY` is unchanged.

## Historical decision — forward-only, task-gated candidate proof
Use an exact task-selected mode. `PRE_PUBLISH_CANDIDATE_PILOT` permits a separately Founder-authorized trial; `MANDATORY_PRE_PUBLISH` applies to new Source tasks only after a later Founder activation. Existing and explicitly legacy-authorized work stays `PR_FIRST_FINAL_HEAD`, with no automatic fallback from a candidate mode. For candidate tasks, a committed Hn is inspected by a genuinely distinct Native Reviewer; Root independently establishes provenance; the Writer supplies a single-use structured proof to the existing admission Guard through stdin before first publish or each later ordinary push. Continue with exact-H CI, independent final-head review, current-base integration proof, Founder-only merge and separately authorized checkout release. The checkpoints describe transitions, not an engine, hook, worktree, status service, or new approval layer.

## Historical alternatives considered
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

## Historical adoption / rollback decision points
1. Phase 1: independent design review -> Dispatcher exact three-path docs-only Work Order -> separate Founder Source grant -> ordinary guarded PR/CI/independent review/Founder merge, **only after #76 local postmerge release PASS**. Result remains PROPOSED/NON-OPERATIVE.
2. This separately approved exact-path Source delivery preserves WHAT/WHY/HOW ownership: Spec, ADR, bounded Executor L1, existing Review/Delivery L2 and Git Delivery Guard. Its own implementation PR remains in the legacy PR-first mode. The merged Source proves only observable implementation and delivery criteria; it does not activate Mandatory mode.
3. Only a safe, separately approved Codex real-native pilot with B/G/H local Reviewer visibility, actual correction/equivalence, PR automatic CI, base-drift refusal, full adopted AC receipt, negative Host/WIP refusal and applicable exact-M/postmerge readbacks can establish operational acceptance. Otherwise mark NOT_VERIFIED.
4. A separately Founder-authorized Pilot precedes general activation. On unavailable/unsafe candidate capability, fail closed. There is no fallback from a task-selected candidate mode. Rollback or an exception requires a new Founder-controlled decision and exact scope; a Markdown relabel is not a policy rollback.

## Supersession
The [durable Founder amendment](https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6819767251) records the activation boundary and Founder-controlled delivery authority. The canonical lifecycle now has a single sequence for new NORMAL Source tasks. The retained Guard enum values serve only already-authorized compatibility, not a menu of new Source workflows. TDD remains task-selected: expected RED establishes the missing behavior, GREEN passes it, and REFACTOR preserves behavior. Required tests must pass before candidate review and delivery. Operational HOW points to generic authority and proof procedures; issue-specific history stays here and in the owning Issue.

The 2026-11-12 Founder decision above supersedes the historical Pilot-before-activation condition and the default for newly approved NORMAL Source tasks when PR #100 is Founder-merged. The historical decisions remain recorded as history. Any later rollback or exception requires a new exact Founder decision; it cannot be inferred from missing capability. Historical Issue #70/#76 receipts remain immutable evidence.
