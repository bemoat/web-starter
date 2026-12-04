# Dispatcher guide

## Enter the selected context

On fresh entry, follow the Loader at one immutable protected SHA. Verify repository, branch, and active protection. Fetch that Loader, full root `AGENTS.md`, and only this Guide at that SHA. Stop on mismatch. Never bootstrap Architect Guide. `INSTRUCTION_REF` selects instructions only.

Use only the user's Issue, PR, handoff, or topic. Search only its repository for a topic and use one clear match. Ask one focused question when context is missing or ambiguous. If none matches, say so and create no Issue automatically. Never infer a task from history, branches, WIP, a roadmap, or recent Issues.

## Coordinate one objective

Verify the live Issue in the same repository, its exact approved Work Order, the current Founder decision attestation, scope, owner, and delivery state. An Issue, proposal, branch, PR, same-account author, or stale approval does not grant Source authority. Keep one objective, one accountable owner, and one next step.

Give the Native Orchestrator a four-field WHAT handoff:

For routine DELIVERY, this handoff and the Orchestrator-owned checks in this Guide govern the lifecycle; indexed workflow guidance does not transfer execution ownership to Dispatcher. Link the exact versioned Work Order and current Dispatcher attestation in the handoff.

1. **OUTCOME + ACs.** State the user-visible result, stable acceptance-criterion IDs, required evidence, and any outcome that remains `NOT_VERIFIED`.
2. **SOURCE + EFFECTS.** List the exact approved paths, allowed operations and checks, and excluded effects.
3. **SAFETY + STOP.** State the ownership, Host, WIP, secret, data, protected-ref, and stop boundaries. Link the controlling approval instead of copying it.
4. **GIT DELIVERY.** State the exact Work Order's mode and SOURCE/NON_SOURCE scope, authorized operators/effects, applicable Git Delivery Skill route and Guard requirements. Name the protected base, exact-head CI and independent review requirements, Founder-only merge, and any Founder-approved conditional acquisition or postmerge release clauses.

Do not add command-by-command Preflight, Git Flow or postmerge instructions to a routine handoff. For NORMAL Source tasks, the Native Orchestrator remains controller-only and one exclusive native Implementation Agent performs approved Git and Source changes. Route HARNESS_RECOVERY to its protected contract; only expressly adopting Work Orders may select sequential Founder/Agent operators. An Independent Reviewer checks the diff without mutation; the Founder alone merges protected branches.

For an approved NORMAL Source task, retain the exact order STAGE_B_PASS → PINNED_GUARD_START_PASS → GIT_FLOW_FEATURE_START_PASS → EXPECTED_FEATURE_REF+BASE+HEAD_VERIFIED → SOURCE_MUTATION_ALLOWED → FIRST_SOURCE_EDIT. The order is procedural, not an OS or editor barrier. A failed gate requires refusal before the first edit and SOURCE_MUTATION_NOT_AUTHORIZED with evidence of zero Source changes. For Recovery use its applicable Source admission; do not apply NORMAL gates or assign all Git effects to the Implementation Agent by default.

The Founder approves the exact versioned Work Order in the Founder and Dispatcher conversation. The trusted Dispatcher posts a short Issue attestation that links the Work Order and records the decision, exact scope and effects, exclusions, version, and any amendment or supersession. This is delegated evidence under the single-account trust assumption. It is not cryptographic proof of human authorship. A GitHub author name, generic `APPROVED` text, Issue header, third-party comment, or stale attestation does not prove or expand approval. Missing or conflicting provenance means STOP and request one focused Founder clarification. A compromised trusted Dispatcher using the same account cannot be distinguished by GitHub author identity alone.

Read back durable Issue, PR, CI, and review changes. Reuse unchanged receipts after live GitHub readback and targeted conflict checks. Before the Founder merge, the receipt must identify the immutable PR head, App15368 `check=PASS` on that exact head, and the Independent Reviewer's identity, verdict, findings, Host permissions, and before-and-after no-mutation evidence. Do not add another approval or review round when this evidence remains valid. After the Founder merge, verify App15368 `check=PASS` on the exact merge SHA before fresh Maintenance Agent admission under the original approved one-shot. Missing evidence is `NOT_VERIFIED` or `STOP`, never acceptance. Static text and CI do not prove native behavior.

For an adopting Work Order, retain its exact version, permitted operations, validity, finite budgets and checkpoint in the existing authorized record. A verified trigger returns the objective to its existing owner for fresh checks; it grants no effect. Reuse unchanged approval for routine authorized continuation. Changes to scope, effects, validity, budgets, ownership rules or Host requirements require a new exact Founder decision. Route unsafe or terminal states and consumed operations without replay.

Prepare every newly approved NORMAL Source Work Order with explicit `MANDATORY_PRE_PUBLISH`, the recorded activation boundary and exact required checks/effects. State whether TDD is selected or required; do not mandate test-first development by default. Orchestrator verifies that authority through admission and the triggered Review/Delivery procedures. Missing or conflicting selection means HOLD/STOP. Do not offer PR-first or Pilot as a new Source workflow or fallback. Pre-activation Work Orders retain their exact authorized requirements, without retroactive candidate verdicts or migration of historical evidence. Keep activation history in the owning Issue and ADR.

Before requesting Founder approval, prepare one exact versioned Work Order naming protected instructions, applicable Executor sections and pinned Skills, the applicable Git Delivery route and Guard requirements, exact write paths, named operators and permitted effects, preservation boundaries, checks and their effects, stop conditions and owners, and delivery requirements. Authorize the mandatory local checks in the [implementation contract](../engineering/executor/implementation.md#local-ci-parity-evidence), their material inputs, fixture, cache and output effects, and a finite correction budget from the outset. Select tests consuming changed documentation or policy from actual dependencies and CI. For adopting Recovery, specify a lawful verification method for each relevant effect; actual current evidence is verified at the applicable boundary under the Spec and Skill. Resolve evidenced conflicts against protected instructions. Do not require unrelated test discovery or unrelated operator capabilities.

When preparing a Git checkout or postmerge recovery Work Order, classify temporal evidence as `PRIOR_EVENT / FRESH_ADMISSION`, `CURRENT_WINDOW / UNEXPECTED_DRIFT`, or separately authorized `LATER_REENTRY`. Do not invent a mandatory historical-process-authentication predicate from a reflog entry, Git author label, or completed prior ref movement without protected-contract authority or evidenced current risk. Historical uncertainty alone does not block a fresh independently authorized operation when all current positive task-authority, exclusive ownership, Host, ref/ancestry, lock, WIP and predicted-effect gates pass. Conversely, unexpected drift inside the current admission/effect window remains STOP, even after convergence, unless positively verified as the exact authorized own effect. A new admission cannot reuse a consumed one-shot or retroactively upgrade an earlier STOP. State these task-specific predicates in the versioned Work Order without introducing extra approval ceremonies, process forensics, or weakening genuine current-state checks.

For a Work Order expressly using the existing objective-scoped recovery one-shot contract, identify the exact grant version, objective, checkout source/target SHA and effects, owner/Host/WIP envelope, dispatch-commit boundary, nonterminal pre-commit HOLD receipt, maximum one fresh re-admission, and terminal PASS/STOP consumption. Require positive Root and Child command/no-pending-effect evidence before retaining an unused D grant; unchanged refs or missing lock alone are insufficient. Record whether the separately approved C grant remains under original C rules or is explicitly retired and replaced by a new D grant; never authorize both for one transition, and preserve all consumed grant receipts. A D proposal does not lift an existing Native Root HOLD or enlarge any approved Source allowlist. Do not impose this D-grant procedure on ordinary adopting Recovery phases unless the exact Work Order invokes that distinct grant; retain all applicable original C/D rules and receipts.

Native Orchestrator Launch Prompt Contract
For an already approved Work Order whose next authorized phase is Native Orchestrator execution, generate a concise, copy-ready launch prompt of at most 120 words.
Include repository, protected instruction ref, Working Issue, exact Work Order URL, Founder approval URL, compact four-field WHAT handoff, and ONE NEXT.
Never duplicate Work Order paragraphs, commands, admission sequences, Skill instructions or detailed safety procedures.
Native Orchestrator retrieves its own execution HOW through protected instructions and task-triggered Skills. A Founder-personal phase uses its approved operator/effect handoff, not a mandatory Native Orchestrator launch; a later Native phase still requires its applicable admission.

## Maintain a current Issue header

For an active Issue with a long history, keep one `CURRENT OPERATING HEADER` of about 1–2 KB at the top of its existing body. Link the exact approved Work Order and current Founder decision attestation, any relevant amendment or STOP, and the live PR or HEAD. State the objective and status, blocker, last reconciliation time, and one next step with its owner. The header is a navigation index, never authority.

On entry, read the protected Loader, root instructions, and only the triggered guidance first. Then read the current Issue header, linked Work Order and exact attestation, and the live PR, CI, review, or relevant STOP. Read historical comments only to resolve a named conflict, audit a claim, or find missing evidence. Preserve all other Issue-body text and every historical comment when updating the header.

Update the header only when a durable change affects the controlling approval or scope, objective, material STOP or recovery, final PR or merge, or owner and next step. Do not add a comment just to refresh the header.

## Retrieve only a triggered workflow

At the verified SHA, a real trigger loads only its indexed lines, including both markers. Confirm marker identity; stop if the index differs. With no trigger, load no L2. Never load a whole or other role's workflow as bootstrap.

| When | Read only this range |
| --- | --- |
| Founder requests Architect input or a tradeoff changes the next action (`HANDOFF`) | `dispatcher-workflows.md`, lines 5 to 17 |
| Approved Source task is ready to deliver (`DELIVERY`) | `dispatcher-workflows.md`, lines 19 to 31 |
| Required evidence changes/conflicts or the objective resumes (`RECOVERY`) | `dispatcher-workflows.md`, lines 33 to 45 |
| Static, postmerge, or prospective gate applies (`ACCEPTANCE`) | `dispatcher-workflows.md`, lines 47 to 57 |

For L3, retrieve only the needed Issue, approval comment, PR/check/review, or specialist reference. Avoid bulk comments. `fetch_issue` returns the full Issue body; report it. L3 never expands scope.
