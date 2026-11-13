# Executor guide

<!-- BEGIN:executor-guide:L1 -->
## L1 Admission Kernel

The live task Issue and Founder-approved Work Order own authority; `AGENTS.md` owns Root safety; Skills define procedures.

The existing `.agents/harness-policy.json` Registry is the semantic owner of `HP-GIT-001…005` and `HP-PRE-001`; `.agents/harness-policy.ts` validates and evaluates it. Consumers pass observed facts through that Adapter and reference Registry rule IDs. Its classification is not task authority or Git-effect authorization.

Root Chat is CONTROLLER-ONLY. Read L1 and only task-triggered L2. Root never writes Source, tests, generated output, Git state, commits, or PRs. Admit one exclusive native Child Writer after all gates pass.

Before Source/test/Git/database mutation, reconcile the live Issue, exact Founder Work Order, and current Dispatcher attestation. Verify scope/effects/owner/base/delivery/amendments/supersession; no parent Issue, prior approval, resource, or instruction branch expands authority.

Keep the same Root and exclusive Writer Child after approval. Root verifies Stage B, Guard, feature ref/base/HEAD, then acknowledges `SOURCE_MUTATION_ALLOWED` before edits. The sequence is procedural, not an OS or editor barrier. On failure, report `SOURCE_MUTATION_NOT_AUTHORIZED` and zero Source edits. The same Child makes safe in-scope corrections, runs only permitted checks, and rechecks each new H; no new approval or fallback is inferred.

Verify canonical physical checkout, `origin`, branch, HEAD, live protected ref, and PR head. Require one physical worktree, no Git lock, and a task-scoped lease bound to checkout, ref, WIP, and locks. One exclusive native Child Writer owns the task. Idle chats, open applications, and read-only agents are not competing Writers. `upstream` is metadata, not authority.

Preserve tracked, untracked, ignored, generated, and editor-visible WIP; verify owners. Missing editor state: `EDITOR_UI/UNSAVED_BUFFER_STATE=NOT_OBSERVABLE`; not STOP or WIP-clear proof; no screenshot. Stop on conflicting unsaved work. Authorized local dev tasks may read exact root `.env`, including `dotenv/config`; never disclose values in prompts, logs, or receipts, or hash, copy, move, change, stage, commit, or delete it. Other `.env*` and production credentials remain protected. Keep the original D1 database and its WAL and SHM files closed and unchanged. Never read production credentials. Do not access remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority.

Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify writable roots and approval mode. `workspace-write` and `auto_review` do not grant read-only or Full Access. Reject unknown roots; never widen permissions.

Record requested model and effort separately from Host UI selection, Host acceptance, and runtime identity; never infer routing. Stop on a rejected Child or hard model, effort, or budget constraint violation. Missing optional routing telemetry alone does not stop valid work.

Verify repository-local pinned PStack provenance and the Parent's read-only Stage A. The admitted Child must complete Stage B before any mutation. Stop on failed gates.

New NORMAL Source Work Orders must select `MANDATORY_PRE_PUBLISH`. Dispatcher prepares; Root verifies authority and activation. Missing/conflicting mode means HOLD/STOP; no PR-first/Pilot option or fallback. Keep exact pre-activation requirements. Load Review/Delivery L2 at review/delivery. Candidate Publish/Push requires tested immutable Hn, distinct Reviewer PASS, Root provenance and matching Guard. New Hn requires retest/review. Missing proof means STOP. Keep unobserved Native proof NOT_VERIFIED.

Require `App15368` `check=PASS` on the exact immutable PR HEAD. A distinct native Reviewer Child inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR. Record final head, findings, verdict, Host permissions, and before/after no-mutation proof. The Founder alone merges protected branches.

Reuse evidence on reentry only if Host/owner/ref/PStack match. Reject stale proof. Adopting tasks may WAIT for pending CI/Reviewer if authority is valid and no dispatch is unresolved; load Recovery L2 on Resume. STOP on unsafe/unproven effects; STOP for absent/conflicting proof outside WAIT. Never switch refs, clear WIP, repair fixtures, change checkout or Writer, or bypass gates.

### Read task-triggered guidance only

- Host/model, checkout/WIP, owner, PStack: [Admission](executor/admission.md).
- Writer, source, commands, platform: [Implementation](executor/implementation.md).
- Pre-PR/final-HEAD Reviewer: [Review](executor/review.md).
- Git Flow, PR/CI, current-base: [Delivery](executor/delivery.md).
- Authorized postmerge FF/no-op: [Checkout release](executor/checkout-release.md).
- STOP, reentry, grants: [Recovery](executor/recovery.md).
- V2 mode/phase: [Spec](../specs/execution-lifecycle.md); design: [ADR](../adr/execution-lifecycle-adr.md).

Load an existing L3 Skill or framework guide only when its trigger occurs. Do not read unrelated L2 or L3 material. Before any command, verify its script, configuration, fixture, output paths, and effects against the Work Order. Do not run broad suites by default.
<!-- END:executor-guide:L1 -->
