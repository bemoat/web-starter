<!-- BEGIN:executor-guide:L2:recovery -->
## Recovery

### Expressly adopting Recovery

Read the applicable authority, state, evidence reuse, dispatch and terminal-outcome contract in docs/specs/execution-lifecycle.md.

Use the existing authorized task record to identify the exact blocker, applicable effect, operator, checkpoint, last dispatch/result, evidence dependencies, remaining bounds and next safe action.

For adopting Recovery objectives, classify the blocker using the Spec's HOLD, WAIT, CORRECT and terminal rules. Reuse unchanged evidence; acquire only missing applicable evidence through permitted observations. Do not repeat an unchanged unsupported check.

For an approved sequential ownership transfer, verify outgoing release or attributable current quiescence, resolved dispatch accounting and fresh incoming admission. Do not treat this approved transition as unexplained interference.

Preserve the existing raw-Git observation requirements, lock safety, WIP and protected-data boundaries. Do not repair unknown or unowned state.

Report the disposition, exact missing predicate, evidence, accountable owner and next permitted action. No terminal reentry or unknown-effect replay.

Use the separate Checkout release procedure for authorized postmerge maintenance.

The existing instructions below remain operative for NORMAL and non-adopting Work Orders. For expressly adopting Recovery, use the Spec for actor/effect-specific evidence, planned sequential ownership, and HOLD/WAIT/CORRECT/terminal classification; retain the applicable shared checkpoint, dispatch, retry, raw-Git, lock, protected-data, historical acceptance and separate one-shot restrictions below.

For an adopting Work Order, record its version, phase, expected dependency and trigger, next permitted operation, applicable H/tree/base/merge-base or M, owner and Host, last operation, dispatch and consumption facts, and remaining validity and budgets in existing authorized task evidence. Never record secrets or Guard proof bytes.

Use `WAITING_EVENT` only for a named expected external dependency, such as pending exact-head CI or an expected Reviewer response, while authority remains valid and no consequential dispatch is unresolved. Duplicate, unrelated, delayed or reordered events do not advance the phase or authorize an effect. Remain waiting when expected evidence is safely obtainable and still pending.

Resume only after live readback verifies the exact trigger, checkpoint, valid authority, owner and applicable safety predicates. CI success and Reviewer evidence trigger verification, not authorization. Reuse unchanged authorization for the next already-approved operation without another Founder approval. A new session reconstructs attributable evidence and completes fresh applicable admission; no lease transfers.

`STOP_TERMINAL` is terminal. Unsafe state, invalid or unprovable authority, current-window interference, unknown dispatch or unknown consequential completion cannot be recast as WAIT. `CANCELLED`, `AUTHORITY_EXHAUSTED` and `COMPLETED` are also terminal. A fresh exact Founder decision creates separate authority; it does not reopen a terminal execution or restore a grant. Known expiry or exhausted required budget ends in `AUTHORITY_EXHAUSTED` only when no effect is unresolved.

Resume continues to a next operation. Retry repeats an attempted operation and requires explicit retry authority, a remaining finite attempt and fresh effect-boundary checks. An expected TDD RED remains development evidence, followed by authorized GREEN and REFACTOR cycles. A setup failure is not RED. Required authorized tests must pass before candidate review and delivery. Ordinary authorized test and correction cycles do not grant retry of Git, checkout or other consequential effects.

For a consequential operation, bind a stable identity to grant version, action, actor, target, expected pre-state and attempt ordinal. Existing task evidence records whether dispatch was not released, committed, completed or uncertain. Commit the attempt and any dispatch-bound grant before or when releasing the command, even if it never starts. This is procedural and does not guarantee atomic or exactly-once execution.

After a crash, continue an undispatched operation only with positive proof that no command was released and no actor or effect remains pending. A committed dispatch spends its attempt. Reconcile completed effects read-only and advance without replay. A proven failure can be retried only within explicit remaining authority. Unknown dispatch or Git completion is terminal STOP with no redispatch; matching refs alone do not authenticate the effect. A duplicate event never creates a fresh operation identity.

For NORMAL and non-adopting Work Orders, use a recoverable pre-effect `HOLD` only when the exact Work Order permits it, its authority and required attempt budget remain valid, and attributable evidence proves neither the proof-bearing Guard invocation nor the consequential Git operation for that attempt was dispatched and no actor or effect remains pending. Read-only observations and historical Guard events do not spend that attempt. Host, custody, candidate H/tree, refs, WIP, locks and other applicable safety facts must remain unchanged and safe. Wrong or unprovable authority, exhausted budget, unsafe state, changed bindings, or uncertain dispatch is terminal STOP. A Guard refusal does not itself authorize another invocation or Git attempt.

With the prospective ordinary raw-read policy operative on the consumer’s protected ref, absence of `GIT_OPTIONAL_LOCKS=0` on an ordinary read-only Git observation is not, by itself, evidence of mutation, dispatch or a terminal STOP. Classify observed effects and uncertainty from actual command and checkout evidence. Until that policy is operative, agents continue to set the flag on every raw checkout Git process. The protected probe and Guard continue to require it. An unexpected or unsafe consequential effect, or uncertain dispatch, remains terminal STOP.

Changed H invalidates dependent old-H CI, review, receipts and integration proof. Same-H evidence with a wrong check, base, diff, material input, Reviewer identity or oracle does not qualify. Base drift withdraws readiness until independent review equivalence or fresh review and positive current-base integration are verified. Do not automatically rerun CI, repair a base, push or merge.

Read when a gate fails, evidence changes, or the same task reenters. For NORMAL and non-adopting Work Orders, stop if authority, ownership, Host access, provenance, WIP, fixture identity, protected refs, or command effects are unclear. For expressly adopting Recovery, block the affected effect and use the Spec's disposition rule. Report the exact failed predicate, evidence, current H/base or checkout state, safe next step, and owner. Preserve state. Use `PRE_FLIGHT_NOT_READY` for incomplete admission, `SOURCE_MUTATION_NOT_AUTHORIZED` for a failed pre-edit boundary, and `POSTMERGE_RELEASE_NOT_VERIFIED` for an unsafe or incomplete postmerge release. These describe observed outcomes; they are not additional services.

Do not recover by switching to another checkout, Writer, or permission profile; stashing, cleaning, repairing an unowned fixture, changing a database, or accessing Cloudflare/production; or widening scope to resolve unrelated work. Missing task identity, repository match, or effective authorization is `REPOSITORY_AUTHORITY_MISMATCH / STOP`. An expressly approved sequential operator handoff in adopting Recovery is not a substitution of checkout, Writer, or permission profile to bypass a restriction; follow the Spec.

On same-task reentry, compare live Issue and Work Order, Host, checkout, owner, ref, lock, WIP, and PStack evidence with valid receipts. Reuse only unchanged facts. Material Host, approval, scope, ownership, or ref changes require fresh admission. A lock that appeared and disappeared invalidates that admission; follow the one fresh-scan rule in [Admission](admission.md). Do not identify a lock's actor or poll. For expressly adopting Recovery, apply the Spec's actor/effect-specific evidence and handoff requirements.

Any changed H, base, review, CI, or relevant input invalidates evidence only to the extent its identity depends on that fact. Re-read live PR/check/review state after each authorized push. A green check on a stale H, matching SHA with the wrong oracle, or static text for native behavior is not PASS. Record unobserved AC-03/06/08/09/10 behaviors as `NOT_VERIFIED`, and unobserved metrics as `NOT_MEASURED`; do not create negative tests on the live checkout. AC-06 efficiency dogfooding requires a separately authorized later task.

One-shot PASS or terminal STOP consumes that grant; do not replay it. A nonterminal hold may reenter only when the governing Work Order expressly permits it and evidence proves no state-changing command was dispatched. For postmerge release use the distinct [Checkout release](checkout-release.md) procedure; never duplicate its command rules or inherit a Writer lease.
<!-- END:executor-guide:L2:recovery -->
