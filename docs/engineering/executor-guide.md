# Executor guide

<!-- BEGIN:executor-guide:L1 -->
## L1 Admission Kernel

This bounded section is the only default executor-guide read. Root `AGENTS.md` owns the Root safety kernel. The live task Issue and Founder-approved Work Order own authority. Existing Skills own specialist procedures.

Root Chat is CONTROLLER-ONLY. Root reads this section and only the task-triggered L2 sections. Root does not edit Source, tests, generated output, Git state, commits, or PRs. Admit one exclusive native Child Writer only after every gate below passes.

Before any Source, test, Git, or database mutation, verify the live same-repository task Issue and Founder Work Order, the exact write scope and effects, accountable owner, protected ref, and delivery state. A parent Issue, approval, resource, or instruction branch does not transfer authority or expand scope.

After Founder approval, keep the same Root and exclusive Child on the authorized objective. The Work Order must name exact paths, allowed effects, permitted checks, protected base, and PR delivery. The Child implements the change, inspects the exact diff, and fixes warranted in-scope findings. It runs permitted checks and follows guarded commit and publish steps to an actual PR. Do not request another Founder decision for steps or corrections already covered by the Work Order. Repeat only while each pass resolves a concrete finding and makes progress. Stop at an unapproved path or effect, an unsafe state, missing or stale authority or admission evidence, a repeated identical failure, or a pass without progress. Report the missing predicate, evidence, owner, and narrow recovery. After publishing, read back required CI and independent review for the exact PR head. The same Child may correct in-scope CI or review findings and recheck the new head. The Founder alone merges. Keep Root read-only and the Child's write scope exact.

Verify the canonical physical checkout, `origin`, branch, HEAD, upstream, live protected ref, and PR head when one exists. Require one physical worktree, no Git lock, and a current task-scoped lease checked against the checkout, ref, WIP, and locks. No other Writer may share the checkout. Idle chats, open applications, and read-only agents are not competing Writers. `upstream` is metadata, not authority.

Identify and preserve tracked, untracked, ignored, generated, and editor-visible WIP. Give every path an owner and preservation plan. A clean tracked status does not report ignored files. When the Host cannot expose editor windows or unsaved-buffer state, record `EDITOR_UI/UNSAVED_BUFFER_STATE=NOT_OBSERVABLE`. This status alone does not stop admission. It does not prove that unsaved work is absent. Do not require a manual editor window or workspace listing, screenshot, or operator attestation solely to prove that no unsaved buffers exist. Stop if you observe unsaved editor work that conflicts with the task or would be overwritten by an authorized operation. Never open, read, log, hash, copy, move, or change `.env` or another secret file. Keep the original D1 database and its WAL and SHM files closed and unchanged. Do not inspect, substitute, recreate, repair, or checkpoint them. Never read credentials. Do not access remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority.

Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify the current executor's complete effective writable roots and approval mode. `workspace-write` and `auto_review` do not grant read-only or Full Access. Instructions do not enforce filesystem permissions. Do not widen permissions or accept an unclassified root.

Record the requested model and effort separately from Host UI selection, Host acceptance, and runtime identity. Do not infer routing. Stop on a rejected Child or a violation of a hard model, effort, or budget constraint. Missing optional routing telemetry alone does not stop an otherwise valid task.

Verify repository-local pinned PStack provenance and the Parent's read-only Stage A. The admitted Child must complete Stage B before any mutation. Do not assume native plugin activation from configuration. No Source, test, Git, or database mutation may precede all applicable gates.

Require `App15368` `check=PASS` on the exact immutable PR HEAD and a distinct native Reviewer Child that inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR. Record the same final HEAD, findings, verdict, actual Host permissions, and before-and-after no-mutation evidence. The Founder alone merges protected branches.

On same-task reentry, reuse valid evidence for Host, ownership, ref, and PStack while those facts remain unchanged. Recheck after a material change or concrete conflict. Stop when authority, ownership, Host, provenance, WIP, fixture identity, protected refs, or command effects are unclear, or when evidence is missing, stale, or conflicting. Do not switch branches, clear state, repair fixtures, use another checkout or Writer, or bypass a gate.

### Read task-triggered guidance only

- **Host or model diagnostics:** read [L2 Host and model](#l2-host-and-model).
- **PStack admission:** read [L2 PStack](#l2-pstack).
- **Git delivery or final-head review:** read [L2 Git and review](#l2-git-and-review).
- **A local command, test, build, or Typegen operation:** read [L2 Command effects](#l2-command-effects) before the command.
- **Cloudflare, D1, R2, Payload, Wrangler, Next.js, or production work:** read [L2 Platform triggers](#l2-platform-triggers).
- **A STOP or recovery decision:** read [L2 Stop and recovery](#l2-stop-and-recovery).

Load an existing L3 Skill or framework guide only when the task reaches its trigger. Do not read unrelated L2 or L3 material.
Before any command, verify its script, configuration, fixture, output paths, and effects against the Work Order. Do not run broad suites by default.
<!-- END:executor-guide:L1 -->

<!-- BEGIN:executor-guide:L2:host-model -->
## L2 Host and model

Read this section when checking Host permissions, approval behavior, routing, or a Host-risk decision.

Read `.agents/pstack-models.md` and select the active Host profile. The Host-reported boundary must include the selected engineering checkout and its Git administrative files. `auto_review` is not Full Access and does not make `workspace-write` read-only.

`HOST_CAPABILITY` describes the effective sandbox, writable roots, and approval behavior. `TASK_AUTHORIZED_WRITES` lists only the paths and operations in the live Founder-approved Work Order. Report a known ambient boundary and its accepted risk in that Work Order. Do not reuse a task-specific risk decision for another task. A reusable Trusted Workspace baseline is `NOT_ESTABLISHED` unless the Founder separately ratifies the repository, roots, and Host profile. Issue #38's one-off `/Users/boat/projects` acceptance grants no sibling-repository authority.

For a Codex-managed auxiliary visualization workspace, classify its write root only when the Host identifies its purpose and effective roots, and its canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf under the user's Home and Codex Home. Reject symlinks, traversal, or a realpath outside that leaf. The Host may list the leaf's own `.git` as an ambient root. Thread-ID binding may be `THREAD_ID_BINDING_NOT_OBSERVABLE` only when the Host category and safe path are supported and no evidence conflicts. Do not read or write task Source, Git state, or data in that visualization root. Classify temporary roots independently. No other `~/.codex` path, parent, sibling, or unidentified root is accepted.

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

Read this section before Git Flow start or publish, PR delivery, or final-head review. Read the [Git Delivery Skill](../../.agents/skills/git-delivery/SKILL.md) and use its pinned executable and admission guard.

The `origin` URL must be `https://github.com/bemoat/web-starter-v2.git`. Use the one canonical checkout and the verified protected base. Confirm the current ref matches the action, no competing Writer or lock exists, and all tracked, untracked, ignored, and generated WIP has an owner and preservation plan. The exact root `!! .env` entry is path-only metadata. Follow the Skill's metadata guard. Preserve all other WIP.

Set `GIT_FLOW_BIN` to the absolute path of the pinned `git-flow-next` executable and confirm version `2.1.0`. Run the matching guard before every start or publish. Start an authorized feature from protected `dev` with `--no-fetch --no-worktree`. Publish only its matching feature branch and push normally to the verified upstream. Do not finish against protected `dev` or `main`, force-push, rebase shared refs, delete branches, or bypass required checks.

Create an actual PR to the authorized protected base. After each push, read back the live PR, immutable head, required check, and review state. Require App15368 `check=PASS` on the exact final head. Then use a distinct native Reviewer Child to inspect that full immutable diff without Source, test, generated-output, Git, database, data, or PR mutation. Record both Child identities, actual Host and permissions, exact base and head SHAs, findings, verdict, and before-and-after no-mutation evidence. For `workspace-write`, record `HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED`.

The Founder alone merges. A post-Founder-merge checkout release is allowed only by the exact conditional preauthorization in the original Work Order and Git Delivery Skill, after the required exact-merge-SHA checks pass and a separate maintenance Child passes fresh admission. A merged PR alone does not release the checkout.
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

Read this section when a gate fails or evidence changes. Stop when scope, ownership, Host access, provenance, WIP, fixture identity, protected refs, or command effects are unclear. Report the concrete blocker, evidence, recovery, and owner. Preserve the current state.

Do not recover by using another checkout, Writer, permission profile, stash operation, cleanup, database migration, remote Cloudflare call, production action, or deployment. Do not widen scope to resolve an unrelated issue. A missing task identity, repository match, or effective authorization is `REPOSITORY_AUTHORITY_MISMATCH / STOP`.

For same-task reentry, compare the live Issue and Work Order, Host, checkout, owner, ref, lock, WIP, and PStack evidence with the valid receipt. Reuse only unchanged evidence. A material Host, approval, scope, ownership, or ref change requires fresh admission.

After a Founder merge, release a checkout only under the exact preauthorization in the original Work Order and Git Delivery Skill. Verify the merged SHA, origin, live protected ref, owner, locks, all tracked and ignored WIP, and a safe fast-forward path. The former Writer does not retain ownership by default.
<!-- END:executor-guide:L2:stop-recovery -->
