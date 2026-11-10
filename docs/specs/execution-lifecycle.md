# Execution Lifecycle Contract — V1.2 (Forward-only, task-gated candidate review)

Status: `PR_FIRST_FINAL_HEAD` remains operative for ordinary tasks. The exact Issue #70 Work Order adopts this forward-only design and cutover acceptance baseline, but does not activate either candidate mode. Issue: #70. A new Source task may use `MANDATORY_PRE_PUBLISH` only after a separately authorized Native Pilot and explicit Founder activation. A task-specific Pilot likewise requires its own exact Founder-approved Work Order. This Spec grants no Source, Git, Host, Reviewer Issue-metadata, PR, checkout or protected-merge rights, and does not migrate in-flight work such as parked PR #89.

## Ownership, precedence and progressive disclosure

- The live Issue, exact Founder-approved Work Order and verified current decision own scope, effects, AC baseline and timing. Root `AGENTS.md` owns global safety. This Spec defines lifecycle states, phase boundaries, immutable identities, proof transitions and failure semantics only when selected by an authorized task.
- WHAT belongs here. WHY belongs to the [ADR](../adr/execution-lifecycle-adr.md). Mandatory admission and selective WHEN-to-load belong to the retained `docs/engineering/executor-guide.md` L1. Triggered procedures belong to its six real files under `docs/engineering/executor/`; pinned Git Flow command and guard HOW remains in `.agents/skills/git-delivery/SKILL.md`. The canonical [Reviewer acceptance contract](../engineering/reviewer-acceptance.md) owns per-AC proof, refusal and any separately authorized Reviewer receipt. This Spec does not duplicate those procedures or oracles.
- Read this Spec only for an authorized lifecycle mode or phase question. Load the relevant Executor L2 and existing Skill immediately before its effect; load Reviewer acceptance only at its authorized final-HEAD trigger. Do not recursively preload lifecycle, ADR, L2 or L3 documents.
- The six checkpoints are logical transitions, not persistent state, a daemon, an agent router, a hook, a CI job, or a duplicate evidence registry.

## Mode, scope and action selection

Root reads mode and `SOURCE`/`NON_SOURCE` scope from the exact current Founder-approved task Work Order. Neither mode nor scope may be inferred from local configuration, branch name, receipt text, an Issue header, or a same-account comment. The selected mode applies to `start`, first `publish`, and each later `push`:

| Exact task mode | `start` | First `publish` | Later `push` |
| --- | --- | --- | --- |
| `PR_FIRST_FINAL_HEAD` | Existing protected-base start guard | Existing task-authorized PR-first path | Existing origin/upstream safety; no retroactive candidate requirement |
| `PRE_PUBLISH_CANDIDATE_PILOT` | Existing start guard | Candidate PASS + Root provenance + matching guard | Fresh candidate PASS for the new H + separate guard |
| `MANDATORY_PRE_PUBLISH` | Existing start guard | Mandatory candidate PASS + Root provenance + matching guard | Fresh candidate PASS for each new H + separate guard |

`release` and `hotfix` remain branch kinds, not exemptions for Source work. A Source-containing branch cannot be relabeled `NON_SOURCE` to bypass review. Unknown mode, scope, kind, or action fails closed before a Git effect. This cutover PR and parked PR #89 remain isolated in explicitly authorized legacy mode. There is no automatic fallback from a selected candidate mode.

## 1. ADMIT

A task enters an admitted lifecycle only with current, exact authority, scope, effects, ownership, Host, checkout, WIP, protected-ref, provenance and required evidence. Root remains controller-only; one exclusive Writer owns Source changes. The Writer's first Source edit follows positive Stage B, guarded feature start, verified expected ref/base/HEAD and Root `SOURCE_MUTATION_ALLOWED`. A design, prior grant, or completed checklist alone does not admit a task. Missing or stale evidence remains HOLD/STOP as appropriate and produces no unauthorized effect.

## 2. IMPLEMENT ↔ CANDIDATE REVIEW

The selected Work Order determines whether optional candidate review is authorized. The Issue #70 cutover implementation uses explicitly authorized `PR_FIRST_FINAL_HEAD`; it does not activate candidate review. In a candidate mode, implementation yields committed Hn before candidate review. The rules below define lifecycle boundaries; `docs/engineering/executor/review.md` owns their procedure and evidence equivalence. Candidate PASS is scoped to Hn and never substitutes for independent final-PR-HEAD `REVIEW_PASS`.

- A genuinely distinct Native Reviewer inspects the complete committed Hn diff against Bn/Gn, relevant oracle/fixture/Host inputs, actual Host permissions, and before/after no-mutation evidence. Missing visibility, identity, or evidence is `NOT_VERIFIED`/HOLD. Findings yield `PRE_PR_REVIEW_FAIL`; only the same Writer may make a safe in-scope correction, create a new Hn, and obtain a fresh review. A FAIL or stale receipt denies publish before Git effect. No fixed retries or hidden approval.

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

- A narrowly authorized task-gated Codex committed-candidate pre-PR pilot requires verified Founder V2 adoption; a separately authorized exact-path Phase-2 delivery separating Spec WHAT, ADR WHY, and Executor L1/six L2 HOW; Founder merge and App15368 `check=PASS` on exact M; a fresh Founder-approved task Work Order selecting `PRE_PUBLISH_CANDIDATE_PILOT or post-activation MANDATORY_PRE_PUBLISH`; and positive admission-time Host capability and distinct Reviewer availability. This Spec defines proof boundaries, not agent execution commands; Executor L2 and the Git Delivery Skill own procedural HOW. Candidate-scoped full-diff/no-mutation PASS never substitutes for independent immutable final-PR-HEAD `REVIEW_PASS`. Cursor retains its existing final-PR-HEAD path unless separately authorized and proved. Issue #76/PR #80 are not retroactively migrated. A real Native pilot alone establishes operational proof. No additional files, engine, or approval are implied absent independently evidenced incompatibility and separate exact Founder authorization.
- If Host support or compatibility is unavailable, do not infer V2 activation from a merged Markdown file. There is no automatic fallback from a selected candidate mode. A task must select its mode in its exact Work Order; otherwise HOLD/STOP. Change or rollback of the operative policy requires its own Founder-controlled compatibility decision.
