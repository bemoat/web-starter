<!-- BEGIN:executor-guide:L2:recovery -->
## Recovery

For an adopting Work Order, record its version, phase, expected dependency and trigger, next permitted operation, applicable H/tree/base/merge-base or M, owner and Host, last operation, dispatch and consumption facts, and remaining validity and budgets in existing authorized task evidence. Never record secrets or Guard proof bytes.

Use `WAITING_EVENT` only for a named expected external dependency, such as pending exact-head CI or an expected Reviewer response, while authority remains valid and no consequential dispatch is unresolved. Duplicate, unrelated, delayed or reordered events do not advance the phase or authorize an effect. Remain waiting when expected evidence is safely obtainable and still pending.

Resume only after live readback verifies the exact trigger, checkpoint, valid authority, owner and applicable safety predicates. CI success and Reviewer evidence trigger verification, not authorization. Reuse unchanged authorization for the next already-approved operation without another Founder approval. A new session reconstructs attributable evidence and completes fresh applicable admission; no lease transfers.

`STOP_TERMINAL` is terminal. Unsafe state, invalid or unprovable authority, current-window interference, unknown dispatch or unknown consequential completion cannot be recast as WAIT. `CANCELLED`, `AUTHORITY_EXHAUSTED` and `COMPLETED` are also terminal. A fresh exact Founder decision creates separate authority; it does not reopen a terminal execution or restore a grant. Known expiry or exhausted required budget ends in `AUTHORITY_EXHAUSTED` only when no effect is unresolved.

Resume continues to a next operation. Retry repeats an attempted operation and requires explicit retry authority, a remaining finite attempt and fresh effect-boundary checks. An expected TDD RED remains development evidence, followed by authorized GREEN and REFACTOR cycles. A setup failure is not RED. Required authorized tests must pass before candidate review and delivery. Ordinary authorized test and correction cycles do not grant retry of Git, checkout or other consequential effects.

For a consequential operation, bind a stable identity to grant version, action, actor, target, expected pre-state and attempt ordinal. Existing task evidence records whether dispatch was not released, committed, completed or uncertain. Commit the attempt and any dispatch-bound grant before or when releasing the command, even if it never starts. This is procedural and does not guarantee atomic or exactly-once execution.

After a crash, continue an undispatched operation only with positive proof that no command was released and no actor or effect remains pending. A committed dispatch spends its attempt. Reconcile completed effects read-only and advance without replay. A proven failure can be retried only within explicit remaining authority. Unknown dispatch or Git completion is terminal STOP with no redispatch; matching refs alone do not authenticate the effect. A duplicate event never creates a fresh operation identity.

Changed H invalidates dependent old-H CI, review, receipts and integration proof. Same-H evidence with a wrong check, base, diff, material input, Reviewer identity or oracle does not qualify. Base drift withdraws readiness until independent review equivalence or fresh review and positive current-base integration are verified. Do not automatically rerun CI, repair a base, push or merge.

Read when a gate fails, evidence changes, or the same task reenters. Stop if authority, ownership, Host access, provenance, WIP, fixture identity, protected refs, or command effects are unclear. Report the exact failed predicate, evidence, current H/base or checkout state, safe next step, and owner. Preserve state. Use `PRE_FLIGHT_NOT_READY` for incomplete admission, `SOURCE_MUTATION_NOT_AUTHORIZED` for a failed pre-edit boundary, and `POSTMERGE_RELEASE_NOT_VERIFIED` for an unsafe or incomplete postmerge release. These describe observed outcomes; they are not additional services.

Do not recover by switching to another checkout, Writer, or permission profile; stashing, cleaning, repairing an unowned fixture, changing a database, or accessing Cloudflare/production; or widening scope to resolve unrelated work. Missing task identity, repository match, or effective authorization is `REPOSITORY_AUTHORITY_MISMATCH / STOP`.

On same-task reentry, compare live Issue and Work Order, Host, checkout, owner, ref, lock, WIP, and PStack evidence with valid receipts. Reuse only unchanged facts. Material Host, approval, scope, ownership, or ref changes require fresh admission. A lock that appeared and disappeared invalidates that admission; follow the one fresh-scan rule in [Admission](admission.md). Do not identify a lock's actor or poll.

Any changed H, base, review, CI, or relevant input invalidates evidence only to the extent its identity depends on that fact. Re-read live PR/check/review state after each authorized push. A green check on a stale H, matching SHA with the wrong oracle, or static text for native behavior is not PASS. Record unobserved AC-03/06/08/09/10 behaviors as `NOT_VERIFIED`, and unobserved metrics as `NOT_MEASURED`; do not create negative tests on the live checkout. AC-06 efficiency dogfooding requires a separately authorized later task.

One-shot PASS or terminal STOP consumes that grant; do not replay it. A nonterminal hold may reenter only when the governing Work Order expressly permits it and evidence proves no state-changing command was dispatched. For postmerge release use the distinct [Checkout release](checkout-release.md) procedure; never duplicate its command rules or inherit a Writer lease.
<!-- END:executor-guide:L2:recovery -->
