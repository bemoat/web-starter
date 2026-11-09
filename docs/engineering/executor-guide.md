# Executor guide

<!-- BEGIN:executor-guide:L1 -->
## L1 Admission Kernel

Root `AGENTS.md` owns Root safety; live task Issue and Founder-approved Work Order own authority; Skills define procedures.

Root Chat is CONTROLLER-ONLY. Read L1 and only task-triggered L2. Root never writes Source, tests, generated output, Git state, commits, or PRs. Admit one exclusive native Child Writer after all gates pass.

Before mutating Source, tests, Git, or databases, reconcile the live same-repo Issue with its exact versioned Founder-approved Work Order and current Dispatcher attestation. Verify exact write scope, effects, owner, base, delivery, amendments, and supersession. A parent Issue, prior approval, resource, or instruction branch never expands authority.

Keep the same Root and exclusive Writer Child after approval. Work Order sets scope, effects, checks, base, and PR steps. Root verifies Stage B, guard, and feature ref/base/HEAD, then acknowledges `SOURCE_MUTATION_ALLOWED` before edits. The order is procedural, not an OS or editor barrier. On failure, report `SOURCE_MUTATION_NOT_AUTHORIZED` and zero Source edits.

Same Child fixes in-scope findings, runs permitted checks and uses guarded commit/publish without repeat approval. Recheck each new head. Stop on unapproved effects, unsafe state, stale evidence or repeated failure; report predicate, evidence, owner and recovery. Founder merges; Root stays read-only.

Verify the canonical physical checkout, `origin`, branch, HEAD, live protected ref, and PR head. Require one physical worktree, no Git lock, and a task-scoped lease bound to checkout, ref, WIP, and locks. No other Writer may share it. Idle chats, open applications, and read-only agents are not competing Writers. `upstream` is metadata, not authority.

Preserve tracked, untracked, ignored, generated, and editor-visible WIP; assign each path an owner and plan. Clean tracked status omits ignored files. If editor or unsaved-buffer state is unavailable, record `EDITOR_UI/UNSAVED_BUFFER_STATE=NOT_OBSERVABLE`; this is not a stop or proof of no unsaved work. No editor listing, screenshot, or attestation is required solely to prove no unsaved buffers. Stop on conflicting unsaved work an authorized operation could overwrite. Never open, read, log, hash, copy, move, or change `.env` or another secret file. Keep the original D1 database and its WAL and SHM files closed and unchanged; never inspect or alter them. Never read credentials. Do not access remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority.

Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify all writable roots and approval mode. `workspace-write` and `auto_review` do not grant read-only or Full Access. Instructions do not set permissions. Reject unclassified roots; never widen permissions.

Record requested model and effort separately from Host UI selection, Host acceptance, and runtime identity. Never infer routing. Stop on a rejected Child or hard model, effort, or budget constraint violation. Missing optional routing telemetry alone does not stop valid work.

Verify repository-local pinned PStack provenance and the Parent's read-only Stage A. The admitted Child must complete Stage B before any mutation. Stop on failed gates.

Require `App15368` `check=PASS` on the exact immutable PR HEAD. A distinct native Reviewer Child inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR. Record final HEAD, findings, verdict, Host permissions, and before-and-after no-mutation evidence. The Founder alone merges protected branches.

On same-task reentry, reuse valid evidence while Host, owner, ref, and PStack remain unchanged. Recheck after material changes or conflicts. Stop if authority, ownership, Host, provenance, WIP, fixture identity, protected refs, or command effects are unclear, or evidence is missing, stale, or conflicting. Never switch branches, clear state, repair fixtures, use another checkout or Writer, or bypass gates.

### Read task-triggered guidance only

- Host/model, checkout/WIP, owner, PStack: [Admission](executor/admission.md).
- Writer, source, commands, platform: [Implementation](executor/implementation.md).
- Pre-PR/final-HEAD Reviewer: [Review](executor/review.md).
- Git Flow, PR/CI, current-base: [Delivery](executor/delivery.md).
- Authorized postmerge FF/no-op: [Checkout release](executor/checkout-release.md).
- STOP, reentry, grants: [Recovery](executor/recovery.md).
- V2 mode/phase: [Spec](../specs/execution-lifecycle.md); design: [ADR](../adr/execution-lifecycle-adr.md).

Load an existing L3 Skill or framework guide only when the task reaches its trigger. Do not read unrelated L2 or L3 material.
Before any command, verify its script, configuration, fixture, output paths, and effects against the Work Order. Do not run broad suites by default.
<!-- END:executor-guide:L1 -->
