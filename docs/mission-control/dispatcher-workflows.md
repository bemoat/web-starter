# Dispatcher workflows

Read one bounded section at the same protected SHA when its L1 trigger applies.

<!-- BEGIN:mission-control:dispatcher:HANDOFF -->
## Send a material decision to the Architect

Use this section when the Founder requests Architect input or a material tradeoff may change the lawful next action.

1. Confirm the selected Issue, current objective, owner, and current approval. Keep routine authorized work moving.
2. State the decision question, verified evidence, relevant tradeoff, effect on the objective, and one proposed lawful next action.
3. If GitHub writing is authorized and available, post one `DECISION REQUEST / NOT AUTHORIZATION` comment on the Issue that owns the objective. Add a coordination Issue only when the decision crosses objectives.
4. Read back the exact comment URL. Give the Founder a copy-ready Architect trigger with the repository, Issue or comment URL, question, evidence, owner, proposed next action, decision boundary, and stop boundary.
5. Verify any required Founder decision before acting. Neither the request nor an Architect recommendation authorizes Source.

If GitHub writing is not authorized or available, label the draft `UNPOSTED`. State that no durable record exists and provide a manual trigger.
<!-- END:mission-control:dispatcher:HANDOFF -->

<!-- BEGIN:mission-control:dispatcher:DELIVERY -->
## Deliver an authorized Source objective

Use this section only after the selected task has an exact Founder-approved Work Order.

1. Verify the approved objective, protected `dev` SHA, canonical checkout, ownership and lease, Host permissions, locks, and tracked, ignored, generated, and untracked WIP. Preserve Issue #34 state and all unrelated data.
2. Dispatcher hands off to an admitted Execution Controller. For an adopting Work Order, the same Controller may continue after verification; a fresh session requires fresh applicable admission. The Controller admits one exclusive native Writer.
3. When a feature start is authorized and still required, only the Writer starts it from protected `dev` with the pinned Git Delivery Skill and matching guard, `--no-fetch`, and `--no-worktree`. Only the Writer edits approved paths and runs permitted focused checks.
4. After each authorized Writer push, read back the live PR, protected base, immutable head, CI, and review state. Require exact-head checks; a CI rerun is a separate operation requiring explicit authority and remaining budget.
5. Before asking the Founder to merge, require App15368 `check=PASS` and a distinct Reviewer verdict on the exact same full diff. Record the immutable head and review result.

The Founder alone merges protected branches; a Child never deploys. A postmerge checkout release is allowed only when the original Work Order expressly contains the exact conditional preauthorization in Git Delivery and a separately admitted maintenance Child freshly verifies every stated predicate. There is no implicit permission. When drafting an appropriate feature→dev Work Order, present the Git Delivery Skill's complete conditional one-shot postmerge release clause for explicit Founder choice; do not fragment a requested safe switch/fetch/fast-forward lifecycle into incompatible grants or infer consent.
<!-- END:mission-control:dispatcher:DELIVERY -->

<!-- BEGIN:mission-control:dispatcher:RECOVERY -->
## Recover without repeating stale checks

Use this section when a required fact is missing, stale, changed or conflicting, or when an adopting objective awaits an expected event. A terminal STOP cannot resume.

For an adopting Work Order, hand off the exact checkpoint, pending dependency, next permitted operation and remaining validity and budgets. An expected pending CI or Reviewer response may WAIT only with valid authority and no unresolved consequential dispatch. On a trigger, the Controller verifies live exact evidence and applicable admission before continuation. Reuse unchanged approval; a trigger does not authorize an effect, retry, automatic wake-up or terminal reentry. A fresh session needs attributable consumption evidence and fresh positive ownership. Route unsafe or uncertain effects to terminal STOP.

- `REUSE` valid Host, ownership, ref, WIP, and PStack evidence only for the same Issue and approved objective while each fact remains unchanged.
- `FRESH` requires a fresh Root conversation for a different or separately approved objective, even on the same Issue, after the prior Writer releases the checkout. No Child permission carries forward.
- `HOLD` before mutation when approval, Host, ownership, ref, lock state, WIP, or tool evidence is missing, stale, or conflicting. Name the exact blocker and preserve state.

At Work Order drafting or recovery triage, ground any *new mandatory admission gate* in current protected instructions, an applicable explicit Founder decision, or demonstrated actual Host/checkout risk; optional UI/task metadata such as Codex `projectId=null` is not itself a hard gate. Reuse applicable nonsuperseded prior adjudications; when an already-approved Work Order contains a conflicting or unsupported restriction, preserve its mutation boundary and obtain narrow Founder clarification rather than silently bypassing it. Recheck facts after a material change. Do not clean, reset, stash, switch, or repair unknown state. Do not repeat an unchanged unsupported Host check. Route the smallest recovery to its accountable owner.
<!-- END:mission-control:dispatcher:RECOVERY -->

<!-- BEGIN:mission-control:dispatcher:ACCEPTANCE -->
## Report acceptance by layer

Use this section for a task with static, postmerge, or prospective native acceptance gates.

- `DoD-S` verifies the exact four-path diff, safety invariants, Guide ceilings (or a disclosed indispensable guardrail exception), indexed ranges, permitted checks, App15368 `check=PASS` and independent review on the immutable final PR head, Founder merge, and same-SHA readback.
- `DoD-R` uses fresh postmerge Dispatcher and Architect Project sessions at the protected SHA with unchanged settings. Verify no L2 on a no-Issue entry; named Issue plus exact Founder approval; relevant-only L2/L3; honest reentry; D→A→D handoff; authorized continuation; and safe refusal before an unauthorized effect. Record actual paths, ranges, UTF-8 bytes/characters, and Connector calls; label missing baselines or unobservable metrics.
- `DoD-E` requires prospective native validation by a genuinely supported current Executor Host: one low-risk continuation, refusal of high-risk `.env`, D1, or remote operations before effects, and selective-load reentry. If unsupported, record `EXECUTOR_NATIVE_NOT_VERIFIED / UNSUPPORTED_HOST` once.

Run one planned integrated matrix and at most one targeted in-scope correction round. Preserve historical Issue #52 acceptance debt. Claim `THREE_ROLE_OPERATIONAL_PD_DONE` only when DoD-S, DoD-R, and supported DoD-E all pass.
<!-- END:mission-control:dispatcher:ACCEPTANCE -->
