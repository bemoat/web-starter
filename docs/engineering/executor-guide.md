# Executor guide

<!-- BEGIN:executor-guide:L1 -->
## L1 Admission Kernel

Root `AGENTS.md` owns Root safety; live task Issue and Founder-approved Work Order own authority; Skills define procedures.

Root Chat is CONTROLLER-ONLY. Read L1 and only task-triggered L2. Root never writes Source, tests, generated output, Git state, commits, or PRs. Admit one exclusive native Child Writer after all gates pass.

Before mutating Source, tests, Git, or databases, reconcile the live same-repo Issue with its exact versioned Founder-approved Work Order and current Dispatcher attestation. Verify exact write scope, effects, owner, base, delivery, amendments, and supersession. A parent Issue, prior approval, resource, or instruction branch never expands authority.

Keep the same Root and exclusive Writer Child after approval. Work Order sets scope, effects, checks, base, and PR steps. Root verifies Stage B, guard, and feature ref/base/HEAD, then acknowledges `SOURCE_MUTATION_ALLOWED` before edits. The order is procedural, not an OS or editor barrier. On failure, report `SOURCE_MUTATION_NOT_AUTHORIZED` and zero Source edits.

Child corrects in-scope findings, runs permitted checks, and uses guarded commit and publish. Listed steps and in-scope corrections need no repeat approval. Stop for unapproved effects, unsafe state, stale evidence, or repeated failure; report predicate, evidence, owner, and recovery. The same Child fixes in-scope CI or review findings and rechecks the new head. Founder merges; Root stays read-only.

Verify the canonical physical checkout, `origin`, branch, HEAD, live protected ref, and PR head. Require one physical worktree, no Git lock, and a task-scoped lease bound to checkout, ref, WIP, and locks. No other Writer may share it. Idle chats, open applications, and read-only agents are not competing Writers. `upstream` is metadata, not authority.

Preserve tracked, untracked, ignored, generated, and editor-visible WIP; assign each path an owner and plan. Clean tracked status omits ignored files. If editor or unsaved-buffer state is unavailable, record `EDITOR_UI/UNSAVED_BUFFER_STATE=NOT_OBSERVABLE`; this is not a stop or proof of no unsaved work. No editor listing, screenshot, or attestation is required solely to prove no unsaved buffers. Stop on conflicting unsaved work an authorized operation could overwrite. Never open, read, log, hash, copy, move, or change `.env` or another secret file. Keep the original D1 database and its WAL and SHM files closed and unchanged; never inspect or alter them. Never read credentials. Do not access remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority.

Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify all writable roots and approval mode. `workspace-write` and `auto_review` do not grant read-only or Full Access. Instructions do not set permissions. Reject unclassified roots; never widen permissions.

Record requested model and effort separately from Host UI selection, Host acceptance, and runtime identity. Never infer routing. Stop on a rejected Child or hard model, effort, or budget constraint violation. Missing optional routing telemetry alone does not stop valid work.

Verify repository-local pinned PStack provenance and the Parent's read-only Stage A. The admitted Child must complete Stage B before any mutation. Stop on failed gates.

Require `App15368` `check=PASS` on the exact immutable PR HEAD. A distinct native Reviewer Child inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR. Record final HEAD, findings, verdict, Host permissions, and before-and-after no-mutation evidence. The Founder alone merges protected branches.

On same-task reentry, reuse valid evidence while Host, owner, ref, and PStack remain unchanged. Recheck after material changes or conflicts. Stop if authority, ownership, Host, provenance, WIP, fixture identity, protected refs, or command effects are unclear, or evidence is missing, stale, or conflicting. Never switch branches, clear state, repair fixtures, use another checkout or Writer, or bypass gates.

### Read task-triggered guidance only

- Host or model diagnostics: [L2 Host and model](#l2-host-and-model).
- PStack admission: [L2 PStack](#l2-pstack).
- Git delivery or final-head review: [L2 Git and review](#l2-git-and-review).
- A local command, test, build, or Typegen operation: [L2 Command effects](#l2-command-effects).
- Cloudflare, D1, R2, Payload, Wrangler, Next.js, or production work: [L2 Platform triggers](#l2-platform-triggers).
- A STOP or recovery decision: [L2 Stop and recovery](#l2-stop-and-recovery).

Load an existing L3 Skill or framework guide only when the task reaches its trigger. Do not read unrelated L2 or L3 material.
Before any command, verify its script, configuration, fixture, output paths, and effects against the Work Order. Do not run broad suites by default.
<!-- END:executor-guide:L1 -->

<!-- BEGIN:executor-guide:L2:host-model -->
## L2 Host and model

Read this section when checking Host permissions, approval behavior, routing, or a Host-risk decision.

Read `.agents/pstack-models.md` and select the active Host profile. The Host-reported boundary must include the selected engineering checkout and its Git administrative files. `auto_review` is not Full Access and does not make `workspace-write` read-only.

`HOST_CAPABILITY` describes the effective sandbox, writable roots, and approval behavior. `TASK_AUTHORIZED_WRITES` lists only the paths and operations in the live Founder-approved Work Order. Report a known ambient boundary and its accepted risk in that Work Order. Do not reuse a task-specific risk decision for another task. A reusable Trusted Workspace baseline is `NOT_ESTABLISHED` unless the Founder separately ratifies the repository, roots, and Host profile. Issue #38's one-off `/Users/boat/projects` acceptance grants no sibling-repository authority.

For a Codex-managed auxiliary visualization workspace, classify its write root only when the Host identifies its purpose and effective roots, and its canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf under the user's Home and Codex Home. Reject symlinks, traversal, or a realpath outside that leaf. The Host may list the leaf's own `.git` as an ambient root. If the valid leaf's nested `.git` path is absent, record `ABSENT/NOT_APPLICABLE_REALPATH`; absence alone is not a Host failure. Never create or read that optional path. Thread-ID binding may be `THREAD_ID_BINDING_NOT_OBSERVABLE` only when the Host category and safe path are supported and no evidence conflicts. Do not read or write task Source, Git state, or data in that visualization root. Classify temporary roots independently. No other `~/.codex` path, parent, sibling, or unidentified root is accepted.

Check Host policy once for a materially unchanged session. Reuse the valid receipt on same-task reentry. Check again after a material Host, approval, risk, environment, or scope change. Do not probe unrelated windows or enumerate processes without a concrete conflict.

Record each routing step separately:

- `REQUESTED` is the model and effort sent to the native Child dispatch.
- `HOST_UI_REPORTED` is the identified Child's task-card selection, or `NOT_OBSERVABLE` when unavailable.
- `CHILD_SPAWN=PASS` means the Host created one distinct, identifiable, runnable Child. When model and effort are preferences, this meets operational preference admission. It does not prove acceptance or runtime identity.
- `HOST_ACCEPTED` requires Host-returned acceptance for that Child.
- `RUNTIME_VERIFIED` requires evidence of the model and effort served to that Child.

Apply the model sheet's closed fallback rules. Do not infer accepted routing from the request, task card, or a configuration file. Missing optional telemetry alone does not require another spawn or probe. A rejected spawn, no runnable Child, or observed violation of a hard Work Order constraint is a STOP.
<!-- END:executor-guide:L2:host-model -->

<!-- BEGIN:executor-guide:L2:pstack -->
## L2 PStack

Read this section when establishing repository-local PStack provenance or admitting a Child.

The pinned source is `michael-denyer/pstack-claude@356c6e0f978df729eb16f227d795f34d221c5aad`. Verify the local notice and model sheet against that pin, then verify the pinned source's `tools/upstream.json` and `tools/forks.json`. Use those mappings to explain local ports and forks.

For every Skill used, verify that its local file is regular, tracked, contained under the canonical checkout, and has the expected blob at the verified HEAD. Reject symlinks, realpaths outside the checkout, untracked substitutions, and global or cached copies. Verify each source mapping and read the full Skill and the references its workflow requires.

Read `plugins/pstack/skills/poteto-mode/SKILL.md`, `plugins/pstack/skills/poteto-mode/references/codex-tools.md`, the selected Skill, and its required references. Root's read-only Stage A verifies repository identity, protected instruction authority, local configuration, pinned provenance, and tracked Skill identities. Stage A does not admit a Writer or prove native plugin activation.

After authority, checkout, ownership, WIP, and Host gates pass, the Child records its identity, checkout, origin, HEAD, protected SHA, permissions, approval behavior, required file paths and blobs, upstream pin, source mapping, and completed reads. The Child completes these checks before mutation.

If the Host exposes a native source-selection receipt, verify that it selects the pinned local plugin. Stop if the receipt conflicts with the approved source. Configuration files do not prove activation. If activation is not observable and no evidence conflicts, use `PSTACK_SOURCE_MODE=FILE_DIRECT_PINNED_LOCAL` for engineering HOW and record `NATIVE_PLUGIN_ACTIVATION=NOT_OBSERVABLE`. This mode grants no authority, permission, routing, or waiver. The project-local plugin is hook-free. Do not install, update, configure, adapt, or enable PStack hooks.
<!-- END:executor-guide:L2:pstack -->

<!-- BEGIN:executor-guide:L2:git-review -->
## L2 Git and review

Before Git Flow start or publish, PR delivery, or final-head review, read the [Git Delivery Skill](../../.agents/skills/git-delivery/SKILL.md); use its pinned executable and admission guard.

At one verified protected SHA, read the protected Loader and root L1, then only triggered guidance. Retrieve task context in bounded order: live same-repository Issue/header, linked exact versioned Work Order, current Dispatcher attestation and any amendment or supersession, then needed live PR/CI/review evidence. Read historical comments only for a named conflict, audit question, or missing evidence.

`origin` must be `https://github.com/bemoat/web-starter-v2.git`. Use the canonical checkout and verified protected base; confirm ref/action match, no competing Writer or lock, and owned, preserved tracked, untracked, ignored, and generated WIP. Treat exact root `!! .env` as metadata; follow the Skill guard and preserve it. The task lease is positive Root/Child ownership bound to checkout/ref/WIP; a lock is separate. Do not inspect processes. If a lock appears then vanishes, discard admission and perform one fresh full scan without identifying its actor. Any lock at mutation is STOP.

The Root selects only a known or approved absolute `git-flow-next` candidate, without broad filesystem traversal. Before Writer Stage B, the Root verifies its canonical realpath, regular non-symlink file identity, executable access, and literal `<absolute path> version` output exactly `2.1.0 (git-flow-next)`. Record `CLI_PATH_VERIFIED` or `CLI_PATH_NOT_VERIFIED`. The Root admission receipt records `CLI_PATH_VERIFIED`, the actual literal path, and the exact version output on success. The Root must pass the literal verified path to the Writer. Never assume a Child inherits the Root's process environment. The Writer independently verifies the same path and literal version output exactly `2.1.0 (git-flow-next)` and records its path and version readback in the Stage B receipt before PASS, then binds that exact path in its own scoped command environment. An unset or unverified path, wrong version, legacy `git-flow` alias, or PATH-only lookup blocks Stage B and mutation. Reverify after a material Host or file change; reuse only unchanged valid evidence.

For every guarded start or publish, set `GIT_FLOW_BIN` explicitly to the verified absolute path in that command environment and invoke `"$GIT_FLOW_BIN"` directly. Never depend on a shell alias, PATH resolution, or inherited environment. Run the matching admission guard before every start or publish. Start an authorized feature from protected `dev` with `--no-fetch --no-worktree`. Publish only its matching feature branch and push normally to the verified upstream. Do not finish against protected `dev` or `main`, force-push, rebase shared refs, delete branches, or bypass required checks.

For a Source task, record `PINNED_GUARD_START_PASS` only after the matching guard passes. Then start the feature from protected `dev` and verify `GIT_FLOW_FEATURE_START_PASS` and `EXPECTED_FEATURE_REF+BASE+HEAD_VERIFIED`. Before every checkout transition—including feature start, conditional acquisition, and postmerge release—compare expected tracked-path replacements with Host capability and the Work Order. Stop before the transition if any path may be unsafe. Read back command errors, branch, HEAD, status, and tracked-path effects; zero exit does not prove success. These checks also apply when synchronized `dev` makes acquisition a no-op; current authority and positive ownership are still required. Root validates the start readback and acknowledges logical `SOURCE_MUTATION_ALLOWED`; the Writer waits before first edit. The full procedural order is `STAGE_B_PASS → PINNED_GUARD_START_PASS → GIT_FLOW_FEATURE_START_PASS → EXPECTED_FEATURE_REF+BASE+HEAD_VERIFIED → SOURCE_MUTATION_ALLOWED → FIRST_SOURCE_EDIT`. Do not bypass it with a direct branch operation. This is not an operating-system or editor write barrier.

Use the pre-task acquisition one-shot only when the original Work Order grants it and local `dev` trails live protected `dev`. Admit a separate exclusive Maintenance Child after fresh Host-effects, origin/ref, lock/worktree, ownership, WIP, and fast-forward-ancestry checks. It may fetch normally and fast-forward only. If synchronized, do no mutation but verify current authority and positive ownership before recording the no-op. PASS or STOP consumes the one-shot.

Create an actual PR to the authorized protected base. After each push, read back the live PR, immutable head, required check, and review state. Require App15368 `check=PASS` on the exact final head. Then use a distinct native Reviewer Child to inspect that full immutable diff without Source, test, generated-output, Git, database, data, or PR mutation. Record both Child identities, actual Host and permissions, exact base and head SHAs, findings, verdict, and before-and-after no-mutation evidence. For `workspace-write`, record `HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED`. At final-head review, the distinct Reviewer covers every AC in the stable Founder-adopted Issue baseline, separating this PR's delivered scope from outstanding Issue ACs. For each, record its pre-Writer PREMERGE_BLOCKING or expressly approved PROSPECTIVE_POSTMERGE/PILOT classification, chosen oracle/proof mode, current evidence and exact HEAD/fixture/Host identity where material, PASS/FAIL/NOT_VERIFIED (or genuinely prior-authorized NOT_APPLICABLE), and any outstanding owner/trigger. Reject missing ACs, inadequate or stale evidence, unsupported Native/Human PASS, and retrospective blocker-to-debt or N/A relabeling. Source/diff REVIEW_PASS is separate from acceptance: an adopted premerge blocker without PASS means ACCEPTANCE_NOT_READY; if only explicitly approved prospective debt remains, report MERGE_CONSIDERATION_READY / ISSUE_ACCEPTANCE_INCOMPLETE, never overall ACCEPTANCE_PASS. Reviewer cannot change authority or merge.

Before merge, the Root's final delivery receipt records the immutable PR head, exact-head App15368 `check=PASS`, and the distinct Reviewer's identity, verdict, findings, Host permissions, and before-and-after no-mutation evidence. Reuse this complete receipt after GitHub readback and targeted conflict checks. Do not require a second independent-review confirmation or extra Founder or Dispatcher decision while its facts remain unchanged.

The Founder alone merges. After the merge, verify App15368 `check=PASS` on the exact merge SHA. The same active Root, or a newly verified Root reentering the same task, may coordinate the original unused postmerge one-shot. First verify that the prior Writer released ownership. Then admit a fresh exclusive Maintenance Child that checks Host effects, origin, live ref, one worktree, locks, all WIP, ownership, and a safe switch plus fast-forward-only path. Record a postmerge no-op only when the sole checkout is already on local `dev`, tracked state is clean, and `HEAD`, local `dev`, `origin/dev`, and freshly verified live protected `dev` all match, after fresh WIP/lock checks and current authority plus positive exclusive Maintenance ownership. Otherwise use the safe switch/fast-forward-only path. The Maintenance Child alone performs an authorized release. Terminal PASS or STOP consumes the one-shot. Never inherit the Writer lease or replay a consumed STOP. A prior PASS may be read back without replaying its Git effects. The release does not authorize another task. Stop if evidence is missing or changed.
<!-- END:executor-guide:L2:git-review -->

<!-- BEGIN:executor-guide:L2:command-effects -->
## L2 Command effects

Read this section before running a local command, test, build, or Typegen operation. Read the exact script in `package.json`, its referenced configuration, the current Work Order, and the relevant data boundary. Identify every output path and fixture. Run a focused check only when its effects are covered by authority. A command name or local binding does not prove safety.

| Command | Effects to account for |
| --- | --- |
| `pnpm run lint` | Runs ESLint across the repository. |
| `pnpm run typecheck` | Runs TypeScript with `--noEmit`; inspect TypeScript configuration for incremental outputs. |
| `pnpm run check` | Runs the Cloudflare guard, lint, typecheck, and every integration test. Integration tests use persisted local D1 state. |
| `pnpm run test:int -- tests/int/<spec>.int.spec.ts` | Writes through `.wrangler-test/state/v3`. Confirm the exact local fixture before running. |
| `pnpm run test:e2e -- tests/e2e/<spec>.spec.ts` | Loads `dotenv/config` through Playwright, starts `pnpm dev`, uses `.wrangler-test/e2e`, can push Payload schema and generated types, changes test data, and writes Playwright reports and results. |
| `pnpm run test` | Runs integration and E2E suites and combines their database, server, secret-file, generated-file, and report effects. |
| `pnpm run dev` | Starts Next.js. Payload development can generate types and push schema changes to the bound D1 database. |
| `pnpm run devsafe` | Deletes `.next` and `.open-next`, then starts Next.js. |
| `pnpm run build` | Runs `next build`, writes build output, and uses `.wrangler-build/state/<pid>`. |
| `pnpm run generate:types` | Rewrites `cloudflare-env.d.ts` and `src/payload-types.ts`. |

The scripts select separate local persistence paths. Verify their bindings, fixture identity, and collision risk before any writing command. Keep the original D1 database and its WAL and SHM files closed and unchanged. `playwright.config.ts` imports `dotenv/config`, so Playwright may read `.env` indirectly. Never run a command that opens or changes a protected file, database, or unowned output.
<!-- END:executor-guide:L2:command-effects -->

<!-- BEGIN:executor-guide:L2:platform-triggers -->
## L2 Platform triggers

Read this section only when the task touches the named platform or framework. L3 Skills and framework guides load only on a real task trigger.

- **Cloudflare, D1, or R2:** read the [Cloudflare Safety Skill](../../.agents/skills/cloudflare-safety/SKILL.md) before local bindings or data. Do not read credentials, call Cloudflare APIs, access remote resources, run migrations or deployments, touch production, or change settings without separate bounded authority. A Wrangler binding does not prove a database is disposable.
- **Payload schema, API, hooks, or type generation:** read the [Payload Skill](../../.agents/skills/payload/SKILL.md) and its relevant reference before the change.
- **Wrangler command or configuration:** read the [Wrangler Skill](../../.agents/skills/wrangler/SKILL.md) and the installed version's source guide before acting.
- **Next.js code:** read the matching guide under `node_modules/next/dist/docs/` before editing and heed deprecation notices.
- **Production target:** read the relevant platform Skill first and obtain separate bounded authority before any production operation.
- **ChatGPT Dispatcher or Architect role:** use the protected shared Loader, root instructions, and only the selected role Guide at one immutable instruction SHA. That Guide owns the role workflow and user-led Issue discovery. Keep receipts and handoffs in GitHub. The Executor Guide does not replace that bootstrap or grant authority.
<!-- END:executor-guide:L2:platform-triggers -->

<!-- BEGIN:executor-guide:L2:stop-recovery -->
## L2 Stop and recovery

Read this section when a gate fails or evidence changes. Stop when scope, ownership, Host access, provenance, WIP, fixture identity, protected refs, or command effects are unclear. Report the concrete blocker, evidence, recovery, and owner. Preserve the current state. Use `PRE_FLIGHT_NOT_READY` for an incomplete admission, `SOURCE_MUTATION_NOT_AUTHORIZED` for a failed pre-edit boundary, and `POSTMERGE_RELEASE_NOT_VERIFIED` for an unsafe or incomplete postmerge release. These are observed outcomes, not extra gate services.

Do not recover by using another checkout, Writer, permission profile, stash operation, cleanup, database migration, remote Cloudflare call, production action, or deployment. Do not widen scope to resolve an unrelated issue. A missing task identity, repository match, or effective authorization is `REPOSITORY_AUTHORITY_MISMATCH / STOP`.

For same-task reentry, compare the live Issue and Work Order, Host, checkout, owner, ref, lock, WIP, and PStack evidence with the valid receipt. Reuse only unchanged evidence. A material Host, approval, scope, ownership, or ref change requires fresh admission.

After a Founder merge, release a checkout only under the exact preauthorization in the original Work Order and Git Delivery Skill. Verify the merged SHA, origin, live protected ref, owner, locks, all tracked and ignored WIP, and a safe fast-forward path. The former Writer does not retain ownership by default.

Static documentation or CI cannot establish the native behavior in AC-03, AC-06, AC-08, AC-09, or AC-10. Record each unobserved behavior as `NOT_VERIFIED` and each unobserved metric as `NOT_MEASURED`. Do not create a negative test on the live protected checkout. AC-06 efficiency dogfooding requires a separately authorized later engineering task.
<!-- END:executor-guide:L2:stop-recovery -->
