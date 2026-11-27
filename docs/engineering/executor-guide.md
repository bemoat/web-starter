# Executor guide

<!-- BEGIN:executor-guide:L1 -->
## L1 Admission Kernel

The live task Issue and Founder-approved Work Order own authority. `AGENTS.md` owns Root safety.

Root Chat is CONTROLLER-ONLY in NORMAL mode. Root never writes Source, tests, generated output, Git state, commits, or PRs.

Before Source/test/Git/database mutation, reconcile the live Issue, exact Founder Work Order, and current Dispatcher attestation. Verify scope/effects/owner/base/delivery/amendments/supersession; no parent Issue, prior approval, resource, or instruction branch expands authority.

For NORMAL `SOURCE`, keep the same Root and one exclusive native Child Writer. Verify repository-local pinned PStack provenance and the Parent's read-only Stage A. Complete Writer Stage B before Source effects. Root verifies Stage B, Guard, and feature ref/base/HEAD before `SOURCE_MUTATION_ALLOWED`. Without it, report `SOURCE_MUTATION_NOT_AUTHORIZED` and zero Source edits.

Verify canonical physical checkout, `origin`, branch, HEAD, live protected ref, and applicable PR head. Require one worktree, no Git lock at the effect boundary, exclusive custody bound to checkout, ref and WIP, and no pending effect. Idle chats, open applications, and read-only agents are not competing Writers.

Preserve tracked, untracked, ignored, generated, and editor-visible WIP and verify owners. Record missing editor state as `EDITOR_UI/UNSAVED_BUFFER_STATE=NOT_OBSERVABLE`. Stop on conflicting unsaved work. Authorized local dev tasks may read exact root `.env`, including `dotenv/config`. Preserve it per `AGENTS.md` and never disclose values in prompts, logs, or receipts. Keep the original D1 database and its WAL and SHM files closed and unchanged. Never read production credentials. Do not access remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority.

Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify writable roots and approval mode. `workspace-write` and `auto_review` do not grant read-only or Full Access. Reject unknown roots; never widen permissions.

Record requested model and effort, Host selection and acceptance, and runtime separately. Stop on a rejected Child or hard model, effort, or budget constraint violation.

For checkout-only `NON_SOURCE` postmerge maintenance, use the Checkout release route and admit one exclusive Maintenance Child under the unused grant. NORMAL Source PStack Stage A/B, the AC ledger, Git Delivery Guard, and candidate review apply to Source work. The maintenance route requires common safety, exact-merge evidence, and a fresh pre-effect check. `HARNESS_RECOVERY` follows the separate route in `AGENTS.md`.

New NORMAL Source Work Orders must select `MANDATORY_PRE_PUBLISH`. Root verifies authority and activation. Missing/conflicting mode means HOLD/STOP. Keep exact pre-activation requirements. Publish/Push requires tested immutable Hn, distinct Reviewer PASS, Root provenance and matching Guard. New Hn requires retest and review. Keep unobserved Native proof NOT_VERIFIED.

Require `App15368` `check=PASS` on the exact immutable PR HEAD. A distinct native Reviewer Child inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR. Record final head, findings, verdict, Host permissions, and before/after no-mutation proof. The Founder alone merges protected branches.

Reuse unchanged evidence on reentry only within the same authority and applicable Host, owner, ref, WIP, and provenance bounds. Reject stale proof. Adopting tasks may WAIT for pending CI/Reviewer if authority is valid and no dispatch is unresolved. Load Recovery L2 on Resume. STOP on unsafe/unproven effects or absent/conflicting proof outside an authorized HOLD or WAIT. Preserve WIP and never bypass effect gates.

### Read task-triggered guidance only

- Host/model, checkout/WIP, owner, PStack: [Admission](executor/admission.md).
- Writer, source, commands, platform: [Implementation](executor/implementation.md).
- Pre-PR/final-HEAD Reviewer: [Review](executor/review.md).
- Git Flow, PR/CI, current-base: [Delivery](executor/delivery.md).
- Authorized checkout-only postmerge maintenance: [Checkout release](executor/checkout-release.md).
- STOP, reentry, grants: [Recovery](executor/recovery.md).
- V2 mode/phase: [Spec](../specs/execution-lifecycle.md); design: [ADR](../adr/execution-lifecycle-adr.md).

L2 size is advisory: warn above 8,000 characters; above 12,000, consider trigger-based refactoring after removing duplication. Never block admission or delivery on L2 length alone.

Load an existing L3 Skill or framework guide only when its trigger occurs. Do not read unrelated L2 or L3 material. Before any command, verify its script, configuration, fixture, output paths, and effects against the Work Order. Do not run broad suites by default.
<!-- END:executor-guide:L1 -->
