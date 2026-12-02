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

## Event-driven execution V1 decision

Status: `BOUNDED_RESUME_FIRST` is Founder-accepted for `EVENT_DRIVEN_EXECUTION_V1` under the [Session 1 acceptance attestation](https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6822171333); implementation is included in PR #100, pending final review and Founder merge. The [Session 1 instruction](https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6820838003) and [Founder extension approval](https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6820888828) bounded the sequential scope. They preserve Root controller-only, actual admission, operation consumption and Founder-controlled canonical Git. They grant no unattended execution. Session 1 allowed a patch where direct Writer admission was unavailable.

### Problem and selected approach

CI completion, Reviewer responses and Founder merge arrive after the initiating operation. Requiring the Founder to approve the same unchanged scope at every return adds coordination without improving authority. Conversely, treating a green event as permission can repeat Git effects, revive consumed grants or use stale review.

The selected approach keeps one bounded Work Order and resumes its existing lifecycle from a verified checkpoint. The Founder approves objective, effects, ownership rules, validity and finite budgets once. Each trigger prompts fresh verification of authority, evidence and safety before the next effect. Routine authorized progress needs no repeat approval. A changed boundary, terminal state or exhausted grant requires a distinct exact decision.

The execution states describe whether the current task is active, waiting or terminal. They do not replace candidate review, guarded delivery, final review, current-base integration or maintenance. The Spec owns those state and trigger contracts. Existing Executor guidance and Git Delivery retain generic operational HOW; Issue-specific activation history stays in this ADR and the owning Issue.

### Why operation grants remain separate

Objective authorization can outlive a pending check. A publish attempt or checkout-release one-shot cannot safely remain replayable for the same duration. Keeping authorization separate from operation consumption permits useful resume while preserving at-most-one authorized dispatch for each operation attempt.

Dispatch can succeed without a completion response. No existing Host or GitHub event provides a transactional exactly-once guarantee across approval, command release and observation. A committed attempt therefore remains spent, and an unknown result fails closed. Read-only reconciliation can establish completion without repeating the effect. This trades automatic recovery for preserved state and an auditable boundary.

Postmerge maintenance changes checkout ownership and local refs after Source delivery. Its original objective-specific one-shot remains separately consumed. Founder merge and exact-M CI permit fresh admission only when that grant exists and remains unused. They never transfer the Writer's lease or supply release authority.

### Alternatives rejected and Host limits

- Reapprove every CI, review or merge notification. This duplicates an unchanged Founder decision and encourages repeated approval prompts.
- Treat every event as execution permission or retry. Delayed and duplicate notifications can repeat effects, and event payloads do not establish current refs, authority or Reviewer independence.
- Reuse a terminal execution or reset consumption on fresh-session admission. That erases the distinction between resume, retry and recovery.
- Add a workflow engine, state database, webhook service or new Guard protocol. The existing task record and operation boundaries are sufficient for bounded manual continuation. More infrastructure has no established benefit for this scope.
- Enable unattended GitHub-event-to-Codex resume now. Actual task-bound wake-up, persistence and delivery behavior are unverified. Even future capability would need separate Founder authorization for unattended execution.

Manual resume is feasible as a Founder-controlled return to an existing authorization. Same-session continuation depends on actual Host support. A fresh session needs fresh admission and attributable checkpoint/consumption evidence; prior session text alone cannot transfer ownership. `AUTO_WAKE=NOT_VERIFIED` remains explicit. No model label, document or CI result establishes Native capability.

### Safety and compatibility

The extension preserves exactly one canonical NORMAL Source workflow. New Source Work Orders after the recorded activation explicitly select `MANDATORY_PRE_PUBLISH`. Candidate review precedes guarded publish/push; exact-H CI, independent final-head review, current-base integration and Founder-only merge remain required. TDD RED/GREEN/REFACTOR and the passing-required-tests boundary remain unchanged. Historical Work Orders retain their exact approved requirements, not a newly selectable PR-first fallback.

No boundary expands Host permissions, allows Root Source writes, removes Reviewer independence or weakens checkout, ownership, WIP, lock, secrets or D1 isolation. HARNESS_RECOVERY remains separate. Issue #97 is not admitted, amended or executed through this extension. Missing required evidence stays `NOT_VERIFIED`. Sequential design sessions do not stand in for independent Native review.

### Incremental dogfood and rollback

The first boundary is Founder acceptance of the two-document design. The second is the separately controlled implementation session within its approved paths, including any conditional file only on demonstrated necessity. Neither boundary authorizes this author to implement, spawn, commit, push or alter GitHub state.

Later dogfood uses a separately approved worthwhile task that explicitly adopts the contract. It starts with manual resume at a real pending CI or review boundary, then observes duplicate/stale-event refusal and bounded correction where authorized. Postmerge continuation is observed only with an original unused release grant and fresh Maintenance admission. Crash and unknown-result negatives belong in separately authorized isolated fixtures. No artificial live mutation is needed to manufacture evidence.

Acceptance distinguishes structural inspection, fixture behavior and actual Native continuation. Approval count, timing and effort remain `NOT_MEASURED` until observed; fewer coordination loops are a hypothesis. Dogfood is not a new activation prerequisite for the earlier mandatory-review policy cutover.

A Founder-controlled rollback can stop future adoption of this extension or approve a bounded documentation/implementation reversal. It cannot undo effects, restore consumed grants, reopen terminal receipts, remove candidate-review policy or silently migrate running Work Orders. In-flight dispatch must be reconciled before any new effect. Existing authorized tasks retain their exact boundaries until a distinct Founder decision changes them.

### Historical decisions and supersession boundary

The [direct-cutover amendment](https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6819767251) activates mandatory pre-publish review on Founder merge of PR #100 and supersedes the former Pilot prerequisite. That decision remains intact. The later [Event-Driven extension approval](https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6820888828) adds bounded resume to the same PR under two Founder-controlled sessions, with explicit acceptance between them.

This extension removes redundant reapproval only for routine transitions already covered by exact valid authority. It does not supersede terminal STOP, historical consumption, operation retry limits, Root/Reviewer constraints, protected merge, HARNESS_RECOVERY or the separate maintenance grant. PR #100 remains an existing bounded Founder-controlled delivery exception, not general Agent Source or Git authority. The design has been Founder-accepted and the implementation is included in PR #100; final-head review, current-base integration, Founder merge and Native behavioral acceptance are not claimed here.

## Minimum Viable Safe Harness V1: Founder-assisted Recovery

Status: PROPOSED / NON-OPERATIVE until the recorded
prospective activation conditions below are satisfied;
thereafter operative only for expressly adopting
future HARNESS_RECOVERY Work Orders.
Decision owner: Founder.
Owning Issue: #115; coordination: #117.
Requirements: HARNESS-ARCH-REQ-V1.

The Harness exists to enable safe product delivery and repair. Full Agent autonomy is not a prerequisite for useful repair.

Retain NORMAL and HARNESS_RECOVERY. Reuse the existing lifecycle, authority, operation-accounting and evidence contracts.

For expressly adopting future Recovery Work Orders, select the lawful and capable operator before the applicable effect. Separate Source repair admission from unrelated Git delivery capability. The Founder may personally perform expressly authorized Git operations while an admitted Agent performs scoped repair, tests and bounded corrections.

Maintain one active mutator, positive sequential ownership transfer, independent review, exact reviewed-content identity, protected data, actual Host restrictions and required GitHub checks.

Consolidate duplicated requirements under their existing canonical owners. Reject additional execution modes, infrastructure, mandatory failed Agent attempts, repeated ordinary correction approvals and speculative automation.

This decision trades bounded Founder involvement for lower operational complexity. Improve autonomy only where demonstrated value justifies its cost.

Activation requires lawful delivery under the current protected contract, Founder merge, exact-M required CI and a recorded prospective activation boundary. The candidate cannot authorize its own delivery. Preserve NORMAL, historical grants, acceptance debt and separate checkout-release authority.

### Founder constitutional bootstrap resolution

The Founder distinguishes constitutional governance
authority from Agent execution authority.

A governance amendment must not depend recursively
on successful Agent admission where that admission
is the governance conflict being corrected.

The first delivery of this amendment is governed
by an explicit, exact Founder-personal policy-level
supersession recorded in Issue #115.

That decision is external to the previous Agent
execution contract. It must not be represented as
compliance with its historical admission or
emergency eligibility requirements.

The candidate amendment does not authorize its
own delivery.

After protected merge and exact-merge required CI,
future Founder-personal governance amendments follow
the protected [Founder constitutional provision](../specs/execution-lifecycle.md#founder-constitutional-governance-amendments).

No ordinary Agent execution contract is superseded.

### One-time prospective MVSH activation — PR #118

For PR #118 only, the Founder supersedes the
historical lawful-delivery activation prerequisite
for the technically accepted MVSH implementation at
merge SHA
8448d25c91518b8cc39acbafd3b4ac203f473584.

This supersession becomes effective only after
delivery of this combined governance amendment under
the separately recorded Founder constitutional
decision, independent review, Founder-only protected
merge, exact-merge required CI PASS and a recorded
prospective activation boundary.

This provision does not retrospectively certify
historical authority, Guard execution, Native
provenance, Reviewer provenance, emergency
eligibility or operational behavior.

Preserve MFR-04 as a historical governance deviation,
MHA-08/MD-09, all historical acceptance obligations,
Native NOT_VERIFIED outcomes, consumed grants and
separate checkout-release authority.

Future adoption requires an exact Founder-approved
HARNESS_RECOVERY Work Order expressly selecting
the activated MVSH contract.

This decision grants no Agent execution authority.

Rollback requires a new bounded Founder decision. It cannot restore consumed authority or erase historical effects.

This ADR grants no execution authority and proves no Native behavior.

## Web Starter historical execution records

The Web Starter Native-first activation was recorded in [Issue #108](https://github.com/bemoat/web-starter-v2/issues/108#issuecomment-7309228931) after its verified protected merge. Its `EVENT_DRIVEN_EXECUTION_V1` implementation was recorded in PR #100 as pending final review and Founder merge at the historical checkpoint. Issue #97 Native regression acceptance remains NOT_VERIFIED; it is not admitted or modified by this contract. The parked Issue #35 checkout remains under exclusive Founder custody; its files, refs, Git metadata, dependencies, WIP and data are outside active execution scope until the Founder ends the park and fresh authority and admission apply.

### Historical Issue #70 receipt contract

For an Issue whose exact Founder-approved acceptance baseline and metadata grant require a Reviewer-owned Issue receipt (including AC-10 when adopted), genuine independent immutable-final-PR-head source/diff REVIEW_PASS precedes and is distinct from the later receipt gate. The same distinct, identifiable native Reviewer Child may publish only the specifically authorized structured REVIEW_PASS comment to that Issue through an available authorized GitHub Connector, documenting the adopted AC baseline and per-AC classifications, oracles, positive/negative evidence, findings, prospective debts, immutable base/head, App15368 exact-head check/run, Writer/Reviewer Child identities, actual Host/permissions, and before/after no-Source/Git/PR-mutation readbacks; the Issue-comment metadata effect must be disclosed. At publication, report AC-10=PENDING_ROOT_READBACK / NOT_VERIFIED when AC-10 is adopted, and MERGE_CONSIDERATION_READY=PENDING_RECEIPT_GATE; never self-certify a future Root readback. Root must actually read back the Reviewer-authored comment and independently reconcile identity, reviewed HEAD, current base/relevant evidence, exact-head CI and all other premerge blockers before recording AC-10_RECEIPT_GATE=PASS and, only when otherwise warranted, MERGE_CONSIDERATION_READY for Founder discretion. Missing receipt permission, available Connector, independent identity, readback or proof gives ACCEPTANCE_NOT_READY / HOLD; Root may not impersonate Reviewer, amend findings, or silently acquire Issue-write rights. A changed PR HEAD invalidates old-HEAD final review/receipt as final-head evidence: obtain new exact-HEAD CI, independent full-diff review and an explicitly authorized new Reviewer receipt; retain the old receipt only as immutable historical evidence. Do not post duplicates or infer authorization for a second Issue comment from a consumed single-comment grant. No automatic repository-wide Issue-write rule or operative pre-PR Native gate is established here: #70 owns the final lifecycle implementation and fallback.
