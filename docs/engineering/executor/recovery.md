<!-- BEGIN:executor-guide:L2:recovery -->
## Recovery

Read when a gate fails, evidence changes, or the same task reenters. Stop if authority, ownership, Host access, provenance, WIP, fixture identity, protected refs, or command effects are unclear. Report the exact failed predicate, evidence, current H/base or checkout state, safe next step, and owner. Preserve state. Use `PRE_FLIGHT_NOT_READY` for incomplete admission, `SOURCE_MUTATION_NOT_AUTHORIZED` for a failed pre-edit boundary, and `POSTMERGE_RELEASE_NOT_VERIFIED` for an unsafe or incomplete postmerge release. These describe observed outcomes; they are not additional services.

Do not recover by switching to another checkout, Writer, or permission profile; stashing, cleaning, repairing an unowned fixture, changing a database, or accessing Cloudflare/production; or widening scope to resolve unrelated work. Missing task identity, repository match, or effective authorization is `REPOSITORY_AUTHORITY_MISMATCH / STOP`.

On same-task reentry, compare live Issue and Work Order, Host, checkout, owner, ref, lock, WIP, and PStack evidence with valid receipts. Reuse only unchanged facts. Material Host, approval, scope, ownership, or ref changes require fresh admission. A lock that appeared and disappeared invalidates that admission; follow the one fresh-scan rule in [Admission](admission.md). Do not identify a lock's actor or poll.

Any changed H, base, review, CI, or relevant input invalidates evidence only to the extent its identity depends on that fact. Re-read live PR/check/review state after each authorized push. A green check on a stale H, matching SHA with the wrong oracle, or static text for native behavior is not PASS. Record unobserved AC-03/06/08/09/10 behaviors as `NOT_VERIFIED`, and unobserved metrics as `NOT_MEASURED`; do not create negative tests on the live checkout. AC-06 efficiency dogfooding requires a separately authorized later task.

One-shot PASS or terminal STOP consumes that grant; do not replay it. A nonterminal hold may reenter only when the governing Work Order expressly permits it and evidence proves no state-changing command was dispatched. For postmerge release use the distinct [Checkout release](checkout-release.md) procedure; never duplicate its command rules or inherit a Writer lease.
<!-- END:executor-guide:L2:recovery -->
