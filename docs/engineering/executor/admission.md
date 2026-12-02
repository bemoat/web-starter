<!-- BEGIN:executor-guide:L2:admission -->
## Admission

For NORMAL admission, read the shared Loader and L1 at one verified protected SHA. Reconcile the live Issue, exact Work Order, applicable Dispatcher or expressly adopting Native-first Root attestation, and amendments. Retrieve task-relevant PR/CI/review evidence and history for named gaps. The Work Order owns paths, effects, checks, base, mode, and owner.

### Host, owner, and checkout

Select the active Host profile from `.agents/pstack-models.md`. Record `HOST_CAPABILITY` separately from `TASK_AUTHORIZED_WRITES`. Verify actual approval behavior and writable realpaths, including the selected checkout and Git admin files. `auto_review` grants neither Full Access nor read-only enforcement. Apply risk decisions only to their stated scope. A reusable Trusted Workspace baseline is `NOT_ESTABLISHED` without Founder ratification of repository, roots and Host profile. Reject unknown roots and preserve Host settings.

Record requested, UI, spawn, acceptance and runtime evidence per the model sheet. A rejected spawn, no eligible Child, or hard constraint violation is STOP.

For a Codex-managed auxiliary visualization workspace, classify its write root only when the Host identifies its purpose and effective roots, and its canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf under the user's Home and Codex Home. Reject symlinks, traversal, or a realpath outside that leaf. The Host may list the leaf's own `.git` as an ambient root. If the valid leaf's nested `.git` path is absent, record `ABSENT/NOT_APPLICABLE_REALPATH`; absence alone is not a Host failure. Never create or read that optional path. Thread-ID binding may be `THREAD_ID_BINDING_NOT_OBSERVABLE` only when the Host category and safe path are supported and no evidence conflicts. Do not read or write task Source, Git state, or data in that visualization root. Classify temporary roots independently. No other `~/.codex` path, parent, sibling, or unidentified root is accepted.

Verify the physical checkout, effective origin and push destination, branch/HEAD, live protected base, applicable upstream and one worktree. Root assigns exclusive custody bound to checkout, ref and WIP. Account for Writers and effects in attributable records. Idle chats, clean status and absent locks cannot prove custody. Follow the applicable handoff procedure.

Preserve tracked, untracked, ignored, generated and editor-visible WIP. Identify owners and expected path effects. Serialize observations and lock checks through the Git Delivery Skill. Compare refs, index, status, operation markers, locks and command records. Directory mtime alone cannot prove mutation or interference.

Bind evidence to the Work Order, actor, checkout, observed state and effect. Reuse immutable proof at matching identities and share current checkout, unchanged Host policy or pinned PStack evidence within one verified custody window. Each actor verifies the binding and independently checks its identity, actual permissions, custody or independence and applicable tool integrity. Reuse transfers neither permission nor executable trust.

Before effects, verify applicable custody, refs, WIP, locks and dispatch. Reuse current observations while dependencies match. Refresh affected facts after intervening work, handoff, stale observations, or changes to authority, actor, Host, permission, risk, configuration, tools, checkout, refs, WIP or locks. A competing Writer, unexpected drift, unresolved dispatch, lock or operation blocks the effect. Preserve locks and avoid polling. A transient lock invalidates admission. Allow one fresh admission only within the Work Order and after pending work is resolved.

Use the [lifecycle dispositions](../../specs/execution-lifecycle.md#fail-closed-invariants). HOLD requires a named recoverable pre-effect gap, exact permission, remaining budget, unchanged safe state and positive proof of no Guard or Git dispatch or pending actor or effect. WAIT requires a named dependency and valid transition. CORRECT stays with the same Writer within its authorized bound. Actual denial, invalid authority, unsafe state, uncertain dispatch and exhausted authority remain terminal. Apply the separate Recovery or historical procedure where it governs.

The Git Delivery Guard inspects exact root `!! .env` metadata only. Authorized local development Agents/tools may read the actual root `.env` for task-relevant use (including `dotenv/config`). Never disclose contents or hash, copy, move, modify, stage, commit, or delete it. Other `.env*` files and production credentials remain protected. Keep D1 and WAL/SHM closed and unchanged.

### NORMAL Source PStack and Stage B

The [notice](../../../plugins/pstack/NOTICE.md#upstream-release) owns the pin and path/blob inventory. Root Stage A verifies protected instructions, configuration, model sheet, notice and Skill identity; it does not admit a Writer or prove activation. Verify every applicable Skill as a regular tracked file with its expected HEAD blob; reject symlinks, outside realpaths, untracked and cached/global copies. Read the selected Skill. For Codex read the unmodified `plugins/pstack/skills/poteto-mode/references/codex-tools.md` translation rows and applicable `architect`, `how`, `why` or `reflect` entry only.

See [Codex compatibility](#codex-compatibility) for the enabled path.

The Source Writer completes independent Stage B before Source effects. Record the Writer's authority, permission, custody and scope in the shared checkout and PStack evidence. Apply the [Source gate](delivery.md#start-and-source-gate) before editing and [test-only Q0](implementation.md#q0-before-tests) before tests. Admit only ACs adopted by the exact versioned Work Order. Verify stable IDs, semantics, provenance and complete nonduplicate coverage. Preserve approved prospective/deferred and historical results. Other required PR ACs block merge. No fixed count or separate Stage B per-AC ledger applies without an explicit grant requirement. The final-head Reviewer supplies per-AC evidence. Implementation clauses and DoD do not add ACs. Record unproved results as `NOT_VERIFIED`. Missing, altered, stale or unauthorized AC/scope evidence is STOP.

If Host source selection is observable, confirm the pinned local plugin. A conflict is STOP. If activation is not observable and no evidence conflicts, use `PSTACK_SOURCE_MODE=FILE_DIRECT_PINNED_LOCAL` and record `NATIVE_PLUGIN_ACTIVATION=NOT_OBSERVABLE`; this is HOW provenance only, not authority or permission. The local PStack package is hook-free. Do not install, update, configure, or enable hooks.

### Singleton policy consumers

`.agents/harness-policy.json` Registry owns `HP-GIT-001…005`/`HP-PRE-001` meanings/parameters; `.agents/harness-policy.ts` validates/evaluates it. Verify protected blob IDs, import closure, runtime provenance first; versions/copies insufficient. Git Delivery Guard passes observed origin, worktree, WIP, locks, and exact root `.env` metadata to the Adapter, failing closed unless Git rules allow. Check these independently: branch/upstream/ancestry/proof, task authority, Host, Founder, protected data, GitHub. `HP-PRE-001` classifies bounded scratch effects; it never authorizes Git.

Use pre-task checkout acquisition only when the original Work Order explicitly grants it and local `dev` trails live protected `dev`. A separate exclusive Maintenance Child may fetch and fast-forward only after fresh Host, ref, lock, worktree, owner, WIP, and ancestry checks. If already synchronized, verify the authorized no-op and ownership. Terminal PASS or STOP consumes that one-shot. Do not borrow or replay a historical grant.
<!-- END:executor-guide:L2:admission -->

## Codex compatibility

The Codex path uses selected files, protected project docs and authorized Host tools. Project instructions and the Work Order own Feature, Bug Fix, Refactoring, review and delivery. `architect` and `why` are advisory and read-only when scoped so. The upstream `architect` trigger to invoke `arena` is inert; give direct advisory architecture within the approved scope. `how` uses a read-only Solver only when authorized, otherwise the actor answers. `reflect` returns proposals from available context. TDD and verification follow existing selection and Q0. Skill prose grants no effects. Other-Host links, umbrella, worker kickoff, session-effort/transcript helpers, setup, agent panels, worktrees, escalation, resume store, Autopilot and upstream PR/shipping are inert; do not load targets. Expansion requires exact authority and dependency proof.
