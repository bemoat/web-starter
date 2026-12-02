# Executor guide

## Shared Safety Kernel

This kernel applies before every governed effect, including checkout-directed observations, Source and test operations, Git and delivery, authorized metadata writes, protected data access, and Founder-personal operations. Reuse an unchanged protected read; refresh facts relevant to the next effect. Separate Recovery and maintenance admission predicates remain applicable. For designation and custody use [canonical checkout and custody](executor/admission.md#canonical-execution-checkout-and-custody); apply Host checks from the selected route. Follow the [lifecycle](../specs/execution-lifecycle.md) for authority, Recovery and Founder-personal operations.

- The live task Issue and Founder-approved Work Order define permitted files, operations, owner, and environment. Skills define how to perform approved work. An open Issue, PR, parent task, prior approval, or instruction-source branch does not expand scope.
- `.agents/harness-policy.json` is the canonical semantic Registry for `HP-GIT-001…005` and `HP-PRE-001`; `.agents/harness-policy.ts` validates its exact schema and evaluates observed facts. Consumers reference those rule IDs instead of copying rule values. A policy `ALLOW` classifies facts and never grants Founder task authority or overrides Host, ownership, WIP, protected-data, Guard, or GitHub controls.
- Preserve tracked, untracked, ignored, and generated WIP. Do not overwrite, remove, move, stash, reset, clean, or repair work you do not own. Authorized local development tasks and tools may read the exact repository-root `.env` as task-relevant input, including through `dotenv/config`. Do not disclose values in prompts, logs, GitHub, or receipts; do not hash, copy, move, modify, stage, commit, or delete the file. Other `.env*` variants remain protected. Never read production credentials.
- Keep the preserved D1 database and its WAL and SHM files closed and unchanged unless a distinct Founder-approved operation expressly names them. Do not access remote Cloudflare resources or settings, production, migrations, or deployments without separate authority.
- Verify actual Host permissions and approval behavior. `auto_review` does not grant Full Access. Do not escalate, add adapters, enable hooks, install PStack, or change Host configuration.
- Do not add instruction files, CI, dependencies, plugins, hooks, loaders, routers, or other files outside the approved Work Order.
- For NORMAL, non-adopting Recovery and separately authorized checkout release, retain the applicable existing STOP and preservation rules on missing authority, checkout, ownership, Host permissions, provenance, WIP, data identity, scope, CI, or Reviewer independence. For expressly adopting Recovery, block the affected effect and preserve state when a required predicate is not satisfied; classify recoverable deficiencies and terminal outcomes under the activated lifecycle Spec. Missing evidence never grants mutation permission. Invalid or unprovable authority, unsafe state, actual required-operation denial, unresolved consequential dispatch and other governing terminal conditions remain fail-closed terminal STOP. Do not broaden HOLD to historical or consumed grants or separate checkout-release one-shots.

### NORMAL Root and review roles

This section applies to NORMAL mode only. In HARNESS_RECOVERY, the authorized Maintenance Writer follows the [Recovery contract](../specs/execution-lifecycle.md#harness-recovery) without NORMAL Root/Child orchestration.

Root never writes Source, tests, generated files, or Git state, commits, or publishes PRs. Use one physical checkout and one exclusive native Child for authorized effects. Admit a NORMAL Source Writer only after the common safety and Source-specific PStack gates pass. For checkout-only `NON_SOURCE` postmerge maintenance, admit an exclusive Maintenance Child under the [checkout-release procedure](../../docs/engineering/executor/checkout-release.md). Stop if no eligible Child can run.

An Independent Reviewer is a native Child Reviewer instance distinct from the Writer Child. The Writer and Reviewer may share the same Root session, execution Host, and GitHub account. The Reviewer inspects the immutable final PR HEAD and full PR diff and makes no Source, test, generated-output, Git, database, data, or PR mutation. Record both Child identities, the actual Host and permissions, the exact base and head SHAs, findings, verdict, and before-and-after no-mutation evidence. `workspace-write` is not read-only. Admit an optional read-only Solver only when the Work Order permits.

When an observed STOP is evidenced as false, unsupported, or contradictory, or an actual unexpected hazardous event occurred, read `.agents/skills/postmortem/SKILL.md` at the next safe checkpoint for the Issue-scoped receipt and RCA threshold. Contain the STOP and escalate serious risk immediately; do not preload the Skill or invoke it for ordinary expected STOPs.



<!-- BEGIN:executor-guide:L1 -->
## L1 Admission Kernel

The live task Issue and Founder-approved Work Order own authority. The [Shared Safety Kernel](#shared-safety-kernel) owns common safety.

Root Chat is CONTROLLER-ONLY in NORMAL mode. Root never writes Source, tests, generated output, Git state, commits, or PRs.

Before Source/test/Git/database mutation, reconcile the live Issue, exact Founder Work Order, and applicable Dispatcher or expressly adopting Native-first Root attestation. Verify scope/effects/owner/base/delivery/amendments/supersession; no parent Issue, prior approval, resource, or instruction branch expands authority.

For NORMAL `SOURCE`, keep the same Root and one exclusive native Child Writer. Verify repository-local pinned PStack provenance and the Parent's read-only Stage A. Complete Writer Stage B before Source effects. Root verifies Stage B, Guard, and feature ref/base/HEAD before `SOURCE_MUTATION_ALLOWED`. Without it, report `SOURCE_MUTATION_NOT_AUTHORIZED` and zero Source edits.

Verify canonical physical checkout, `origin`, branch, HEAD, live protected ref, and applicable PR head. Require one worktree, no Git lock at the effect boundary, exclusive custody bound to checkout, ref and WIP, and no pending effect. Idle chats, open applications, and read-only agents are not competing Writers.

Apply the [Shared Safety Kernel](#shared-safety-kernel) to WIP and protected data. Preserve editor-visible WIP; record missing editor state as `EDITOR_UI/UNSAVED_BUFFER_STATE=NOT_OBSERVABLE` and stop on conflicts.

Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify writable roots and approval mode. `workspace-write` and `auto_review` do not grant read-only or Full Access. Reject unknown roots; never widen permissions.

Record requested model and effort, Host selection and acceptance, and runtime separately. Stop on a rejected Child or hard model, effort, or budget constraint violation.

For checkout-only `NON_SOURCE` postmerge maintenance, use the Checkout release route and admit one exclusive Maintenance Child under the unused grant. NORMAL Source PStack Stage A/B, the AC ledger, Git Delivery Guard, and candidate review apply to Source work. The maintenance route requires common safety, exact-merge evidence, and a fresh pre-effect check. `HARNESS_RECOVERY` follows the separate [Recovery contract](../specs/execution-lifecycle.md#harness-recovery).

New NORMAL Source Work Orders must select `MANDATORY_PRE_PUBLISH`. Root verifies authority and activation. Missing/conflicting mode means HOLD/STOP. Keep exact pre-activation requirements. Publish/Push requires tested immutable Hn, distinct Reviewer PASS, Root provenance and matching Guard. New Hn requires retest and review. Keep unobserved Native proof NOT_VERIFIED.

Require `App15368` `check=PASS` on the exact immutable PR HEAD. A distinct native Reviewer Child inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR. Record final head, findings, verdict, Host permissions, and before/after no-mutation proof. The Founder alone merges protected branches.

Reuse unchanged evidence on reentry only within the same authority and applicable Host, owner, ref, WIP, and provenance bounds. Reject stale proof. Adopting tasks may WAIT for pending CI/Reviewer if authority is valid and no dispatch is unresolved. Load Recovery L2 on Resume. STOP on unsafe/unproven effects or absent/conflicting proof outside an authorized HOLD or WAIT. Preserve WIP and never bypass effect gates.

Before the first checkout-directed Git observation, follow the protected opening order in [Admission](executor/admission.md#opening-observation).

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
