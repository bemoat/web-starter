# Execution Lifecycle Contract — V1.1 (Task-gated Codex pilot)

Status: PROPOSED / NON-OPERATIVE / CODEX-PILOT-GATED (not general rollout). Issue: #70. This Spec records a conditional lifecycle design; it does not assert a current Founder V2 Contract Decision or activate a runtime mode. Candidate-mode use requires a separate explicit Founder V2 Contract Decision, a separately approved Phase-2 Source PR merged with exact-M App15368 `check=PASS`, and a new task's exact Founder-approved Work Order selecting `CODEX_PRE_PR_CANDIDATE`. At Writer admission, positively verify current Host capability and availability of a distinct native Reviewer; future candidate evidence is not an admission prerequisite. Only after Writer commits candidate H0 may the distinct Reviewer verify full B0/G0/H0 diff visibility, material oracle/fixture/Host inputs and before/after no-mutation evidence and issue candidate-scoped PRE_PR_REVIEW_PASS. After PR publication, a distinct Reviewer must independently verify the actual immutable final PR HEAD and complete effective diff and explicitly issue final-head REVIEW_PASS/FAIL; Root cannot promote candidate PASS. Missing capability or stage evidence yields NOT_VERIFIED/HOLD or safety/authority STOP; PR_FIRST_FINAL_HEAD fallback is permitted only if the exact task Work Order authorizes it. Existing PR_FIRST_FINAL_HEAD remains operative; Cursor remains PR-first. This Spec grants no Source, Git, Host, Reviewer Issue-metadata, PR, checkout or protected-merge rights, and does not retroactively affect Issue #76 or Phase-1 delivery.

## Ownership, precedence and progressive disclosure

- The live Issue, exact Founder-approved Work Order and verified current decision own scope, effects, AC baseline and timing. Root `AGENTS.md` owns global safety. This Spec defines lifecycle states, phase boundaries, immutable identities, proof transitions and failure semantics only when selected by an authorized task.
- WHAT belongs here. WHY belongs to the [ADR](../adr/execution-lifecycle-adr.md). Mandatory admission and selective WHEN-to-load belong to the retained `docs/engineering/executor-guide.md` L1. Triggered procedures belong to its six real files under `docs/engineering/executor/`; pinned Git Flow command and guard HOW remains in `.agents/skills/git-delivery/SKILL.md`. The canonical [Reviewer acceptance contract](../engineering/reviewer-acceptance.md) owns per-AC proof, refusal and any separately authorized Reviewer receipt. This Spec does not duplicate those procedures or oracles.
- Read this Spec only for an authorized lifecycle mode or phase question. Load the relevant Executor L2 and existing Skill immediately before its effect; load Reviewer acceptance only at its authorized final-HEAD trigger. Do not recursively preload lifecycle, ADR, L2 or L3 documents.
- The six checkpoints are logical transitions, not persistent state, a daemon, an agent router, a hook, a CI job, or a duplicate evidence registry.

## 1. ADMIT

A task enters an admitted lifecycle only with current, exact authority, scope, effects, ownership, Host, checkout, WIP, protected-ref, provenance and required evidence. Root remains controller-only; one exclusive Writer owns Source changes. The Writer's first Source edit follows positive Stage B, guarded feature start, verified expected ref/base/HEAD and Root `SOURCE_MUTATION_ALLOWED`. A design, prior grant, or completed checklist alone does not admit a task. Missing or stale evidence remains HOLD/STOP as appropriate and produces no unauthorized effect.

## 2. IMPLEMENT ↔ CANDIDATE REVIEW

The selected Work Order determines whether candidate review is authorized. Under committed-candidate mode, the Writer produces committed H0 and a distinct Reviewer must establish complete current B0/G0/H0 diff visibility, material oracle/fixture/Host inputs, actual permissions, and before/after no-mutation evidence before candidate PASS. A finding may be corrected only by the same Writer within scope; a new committed Hn requires renewed candidate evidence. Missing or changed evidence yields `CANDIDATE_REVIEW=NOT_VERIFIED`. Candidate PASS is candidate-scoped and never substitutes for independent final-PR-HEAD `REVIEW_PASS`.

An authorized Work Order may select `PR_FIRST_FINAL_HEAD` instead. This V1.4.1 restructuring uses that route and does not activate candidate review. Candidate-mode details and no-mutation procedures belong to `docs/engineering/executor/review.md`.

- An actual distinct native Reviewer Child, not Writer, must positively verify complete locally committed candidate diff visibility, actual Host/permissions and before/after no-Source/test/generated/Git/DB/data/PR-mutation evidence. Serialized read-only Git probe HOW belongs to Executor L2 and the existing Git Delivery Skill; `workspace-write` does not enforce read-only. Findings → `PRE_PR_REVIEW_FAIL`; only the same Writer may correct within the approved scope, produce Hn and renew candidate review when a credible safe next action exists. No fixed retries or hidden approval.

## 3. PUBLISH / AUTO CI / CORRECT

For PR-first delivery, the first authorized publish establishes the remote topic ref before the actual PR exists. PR creation is followed by readback of PR identity, base, immutable H, required check and review state. Later same-Writer corrections create a new H and require a normal subsequent push; old-H CI, review, receipt and current-base evidence no longer proves the new H. The distinction between first publish, PR creation and later push is deliberate; `docs/engineering/executor/delivery.md` owns the command sequence and readbacks.

Automatic App15368 `check` applies to the actual PR head. A pending, failed, or stale check is not PASS. If a permitted in-scope correction changes H, obtain fresh checks and any required independent review on the new immutable head. Do not expand Source scope or treat CI as review, current-base proof, or global acceptance.

## 4. READINESS / FOUNDER MERGE

Readiness is evaluated against current H, live base Bcur, merge base Gcur, complete effective diff, relevant oracle/fixture/Host inputs, exact-H CI, independent final-HEAD review, current-base integration, and every adopted premerge blocker. Exact-H green CI alone is insufficient when protected `dev` moves under non-strict required-check integration. Base drift withdraws readiness until review identity/equivalence or a fresh independent review, and positive `INTEGRATION_CURRENT_PASS`, are established.

Only the Founder decides and performs protected merge. A Reviewer source/diff PASS, CI PASS, or static documentation proof alone is not merge readiness or Issue acceptance. Per-AC classifications and evidence remain owned by the canonical Reviewer acceptance contract and the exact controlling Issue.

## 5. POSTMERGE RELEASE

After Founder merge, actual merge SHA M and App15368 `check=PASS` on exact M are separate required proof. A local checkout release is another operation: it requires a separate unused objective-specific one-shot, released Writer ownership, a newly exclusive Maintenance Child and fresh Host/ref/lock/WIP/ancestry checks. A safe no-op and a switch/fast-forward-only release are both governed by that grant. PASS or terminal STOP consumes it; no checkout release is implied by Source delivery. See `docs/engineering/executor/checkout-release.md` for procedure.

## 6. TRACE / ISSUE ACCEPTANCE

Keep proof linked to its adopted AC, observable oracle, immutable H or M, actual fixture/Host where material, independent verdict, and remaining owner/trigger using existing Issue, PR, CI, Reviewer and Native evidence. Do not create a trace database, mandatory per-task spec, extra approval layer, or false backfill.

Distinguish Source/diff `REVIEW_PASS`, exact-H `CI_PASS`, `INTEGRATION_CURRENT_PASS`, Founder merge readiness, delivery, and Issue acceptance. Delivery does not imply that every adopted AC passed. Missing evidence is `NOT_VERIFIED`; only genuinely preauthorized and evidenced `NOT_APPLICABLE` is allowed. Deferred Native/Human proof remains incomplete, not PASS.

## Fail-closed transition semantics

- `CORRECT` means the next safe in-scope Writer action supported by evidence. `HOLD` waits for external CI/Founder action or missing positive evidence without prohibited effects. `STOP` marks an unsafe authority, ownership, Host, budget, or no-safe-path boundary. `NOT_VERIFIED` means a predicate is unproved and blocks wherever required. Report the minimum exact failure, current H/base or checkout, and next safe owner/action.
- A missing local Reviewer capability cannot yield candidate PASS. H or B drift cannot inherit stale final-head or current-base proof. A matching SHA with a wrong oracle or absent negative evidence cannot yield AC PASS. A Reviewer without Issue-write permission cannot publish a receipt; Root cannot impersonate that Reviewer. No merge proceeds with an incomplete premerge gate. A spent one-shot cannot be reused.
- These definitions do not claim observed Native behavior. An actual separately authorized pilot is required before operational acceptance is reported.

## Adoption and migration boundary

- A narrowly authorized task-gated Codex committed-candidate pre-PR pilot requires verified Founder V2 adoption; a separately authorized exact-path Phase-2 delivery separating Spec WHAT, ADR WHY, and Executor L1/six L2 HOW; Founder merge and App15368 `check=PASS` on exact M; a fresh Founder-approved task Work Order selecting `CODEX_PRE_PR_CANDIDATE`; and positive admission-time Host capability and distinct Reviewer availability. This Spec defines proof boundaries, not agent execution commands; Executor L2 and the Git Delivery Skill own procedural HOW. Candidate-scoped full-diff/no-mutation PASS never substitutes for independent immutable final-PR-HEAD `REVIEW_PASS`. Cursor retains its existing final-PR-HEAD path unless separately authorized and proved. Issue #76/PR #80 are not retroactively migrated. A real Native pilot alone establishes operational proof. No additional files, engine, or approval are implied absent independently evidenced incompatibility and separate exact Founder authorization.
- If Host support or compatibility is unavailable, do not infer V2 activation from a merged Markdown file. Use PR-first fallback only when the exact task Work Order permits it; otherwise HOLD/STOP. Change or rollback of the operative policy requires its own Founder-controlled compatibility decision.
