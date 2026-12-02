---
name: git-delivery
description: Use the pinned native Git Flow CLI for protected v2 delivery through GitHub pull requests.
---

# Git delivery

Use this Skill for the v2 `main` and `dev` delivery path. GitHub rulesets own remote protection. The pinned git-flow-next 2.1.0 CLI owns local branch naming and start or publish commands.

## Admission

Before any Git Flow start or publish, verify all of the following in the one canonical checkout:

- The singular effective fetch and push `origin` matches the admitted consumer's protected `HP-GIT-001` canonical URL.
- The checkout is the known workspace, has one physical Git worktree, and has no competing writer.
- Use the Root/Child custody assignment for NORMAL and non-adopting routes and the adopting Recovery contract for sequential ownership. Immediately before each Git effect, verify custody, dispatch and locks using the [Admission procedure](../../../docs/engineering/executor/admission.md#host-owner-and-checkout). Run the matching Guard at each NORMAL Git Flow effect boundary.
- Tracked, ignored, and generated WIP is identified and preserved. The known untracked `AGENTS.md` and `CLAUDE.md` files and standard generated directories are preserved; other untracked or ignored WIP stops admission.
- A feature or release starts from protected `dev`; a hotfix starts from protected `main`.
- Publish is allowed only for the matching `feature/*`, `release/*`, or `hotfix/*` branch.
- The current ref matches the command. Stop on a wrong ref, wrong origin, dirty unowned WIP, or an unexpected branch.

### Bounded local Git observations

Apply the [Shared Safety Kernel](../../../docs/engineering/executor-guide.md#shared-safety-kernel) before checkout-directed observations. Run the protected, verified `git-probe.ts` from its canonical checkout root with `GIT_OPTIONAL_LOCKS=0`. Before dispatch, resolve the actual Node and Git executables selected for the invocation without running checkout Git. Confirm each canonical path resolves to a stable regular executable file and record its path, owner and permissions. Stop on missing or changing identity, a surprising `PATH` target, ambiguous or conflicting selection, unexpected writability, or an unverified probe. Record the selected Git version and the observed Node version. Read `.node-version` and `package.json#engines.node`, then require the same `MAJOR.MINOR` as the pin and compatibility with the declared engine range. The patch version may differ. Stop on incompatible or malformed versions, malformed ranges, or unsupported engine expressions.

For the initial bounded, read-only `snapshot` in NORMAL admission, record `LOCAL_IDENTITY_VERIFIED` when those checks pass. Local identity evidence is sufficient for this step. Publisher or distribution provenance, signing attestations, and package receipts are optional for this step. The verdict covers the executable identity observed in this window. Never substitute raw Git for the opening snapshot. No global `PATH` change, installation, or weakening of Host permissions, custody, WIP/lock checks or the Git Guard is authorized. Consequential Git Flow actions still require the existing Guard with its full verification.

For other probe invocations, retain executable provenance verification. Record verified Node binary provenance and independently verify the selected Git binary with a Host-trusted source that binds its canonical identity to a trusted platform or distribution. Record the Git provenance source and stop if either binary's provenance is missing or unverifiable. A version string, pathname, owner or permissions, local hash, or ad hoc signature alone cannot establish provenance. Any publisher or signature format must supply the Host-trusted binding.

Apply the [NORMAL evidence reuse rules](../../../docs/engineering/executor/admission.md#host-owner-and-checkout) or [adopting Recovery rules](../../../docs/specs/execution-lifecycle.md#evidence-binding-and-reuse). On either route, an actor may use independently verifiable checkout evidence from an authorized observation operator without repeating the invocation. Non-adopting Recovery follows its existing observation procedure. Each actual Git or probe invocation retains its permission and provenance checks. Serialize observations and refresh affected facts through an authorized operator. Reviewers independently inspect the complete reviewed content and attributable before/after no-mutation evidence. If a lawful observation cannot establish an applicable fact, block the effect under its governing disposition. A refused or required probe cannot be replaced with raw Git.

For the current `.node-version=24.22.1` and `engines.node="^22.23.4 || >=24.22.1"`, `24.22.1` and `24.22.3` pass the version check. `24.22.0` stops at the engine floor, and `24.23.0` and `25.22.1` stop at the major/minor check. Record the pin, engine range, observed versions, and verdict. The opening rule applies prospectively.

Its local interface is:

```text
node .agents/skills/git-delivery/scripts/git-probe.ts snapshot
node .agents/skills/git-delivery/scripts/git-probe.ts ancestry <before-oid> <after-oid>
node .agents/skills/git-delivery/scripts/git-probe.ts changed-paths <before-oid> <after-oid>
node .agents/skills/git-delivery/scripts/git-probe.ts check <digest> <custody> <dispatch>
node .agents/skills/git-delivery/scripts/git-probe.ts release-step <digest> <custody> <dispatch> <merge-oid> <ancestry>
```

Use `snapshot` for the opening observation. It reports local branch, refs, index, reported WIP, worktrees and Git locks or operation markers. Retain the digest for a later comparison and recheck WIP ownership and command effects separately. A digest covers the reported worktree status, including paths, and does not hash WIP or establish the identity of an operator. When there is no relevant intervening work, the same observation can serve as the pre-effect evidence. A changed admin directory mtime alone is diagnostic.

For `check` or `release-step`, supply the digest from the last accepted observation in the current window. Use `writer-release` or `founder-quiescence` only when the corresponding custody facts are verified and one exclusive Child is assigned. In an uncontested fresh opening, an attributable Founder/Root accounting for the checkout and its current commands can establish `founder-quiescence`. Use `missing` or `competing` when indicated by the evidence. Dispatch takes `clear`, `pending`, or `unknown`; `clear` requires attributable accounting that no effect remains unresolved. Use `local` for local ancestry or `remote-verified` when M is missing locally and positive remote ancestry from both existing tips to verified M has been established. A candidate release step is read-only evidence for the [Checkout release procedure](../../../docs/engineering/executor/checkout-release.md).

The probe runs fixed Git commands without a shell, with `GIT_OPTIONAL_LOCKS=0`, a restricted environment and helper suppression. It rejects unknown verbs, raw Git options, remotes and mutation commands. Use the existing Guard for guarded effects. The prospective ordinary raw-read policy removes a flag-only hard gate for manually typed `GIT_OPTIONAL_LOCKS=0`; that does not make reads side-effect-free or prove index-refresh immunity. Until this policy is operative on protected `dev`, agents continue to set the flag on every raw checkout Git process. Probe internals and the Guard continue to require it. Findings from the probe do not authenticate Host evidence or grant permission. Remote evidence comes from the authorized GitHub/Guard route.

### Scoped snapshot stability and bootstrap

The snapshot retains the complete ref inventory and transitive symbolic-target chains for `release-step` resolution. Its stability digest includes every ref by default. It may omit only an observed direct tree ref with the exact Codex turn-diff capture/checkpoint shape when no symbolic chain or action input depends on that ref. Ref names, object types, immediate targets and full chains are read back. Unknown, malformed or ambiguous observed refs remain in the digest or cause refusal. If an observed symbolic ref cannot be resolved through its immediate target and the inventory, the probe refuses. Do not blanket-filter `refs/codex/*`, branches, remotes, tags, stash, replace refs or other namespaces. The digest also binds the active branch's configured upstream, merge target, fetch mapping and resolved upstream ref when present. A full inventory and upstream reread must match within each snapshot.

The prospective ref projection is effective only when it is operative on protected `dev`. For an approved task that edits this canonical probe, first use the unchanged protected opening probe; after the edit, never execute the candidate to authenticate canonical checkout state. Use only a separately approved independent raw read-only reconciliation route, with `GIT_OPTIONAL_LOCKS=0` while required by protected policy, preserving the complete ref/upstream inventory, index, WIP, locks, operation markers and worktrees. Keep the protected Guard unchanged for effects. If the protected effect gate cannot be satisfied, stop; do not substitute the candidate probe or invent another route.

### Singleton Registry and Guard

`.agents/harness-policy.json` owns the meanings and values of `HP-GIT-001…005` and `HP-PRE-001`; `.agents/harness-policy.ts` is the validating parser and evaluator. The Guard pins the Adapter blob and verifies its bytes. For NORMAL, Root and Writer independently verify the consumer repository ID, canonical origin, live protected commit and the regular fixed-path Registry blob at that commit. Supply those already-verified nonsecret selectors as `NMPH_REPOSITORY_ID`, `NMPH_ORIGIN`, `NMPH_BASE_SHA`, and `NMPH_REGISTRY_BLOB` in each Guard process. Selectors are not authority. The Guard verifies the local commit and Registry entry without replacement objects or lazy fetch, compares stable module-adjacent Registry bytes, checks the effective origin and live protected ref, and uses one policy for proof parsing and admission. Missing objects stop; it does not fetch them. Proof-free start must also match the live base. The explicit Recovery route retains the existing Web Starter Registry blob pin. The Adapter is loaded synchronously from verified bytes with Node's built-in TypeScript stripper; imports and re-exports fail closed. The Guard passes observed configured origin, worktree, WIP, lock, and exact root `.env` metadata facts to `evaluatePolicy`; it does not authorize from a declared version alone. A missing, altered, stale, conflicting, or unverified Registry/Adapter fails closed.

The Guard uses the Registry's Git-rule classification while preserving independent effective-URL, branch, upstream, ancestry, proof, Host, Founder, protected-data, and GitHub checks. `HP-PRE-001` classifies bounded scratch effects only; its `effectiveEffect` never authorizes a Git command. A policy `ALLOW` cannot override task authority or the Guard's existing action-specific checks.

### Guard self-edit delivery

For Agent-operated self-edit delivery, when the task edits `admission.ts` or its trust loader, the feature-local Guard is not trusted to approve that same change. For the first publish and every later push, Root must:

1. Select the immutable pre-edit Guard from the exact protected `dev` SHA recorded for this task, then verify the protected SHA, Guard blob ID, complete import closure, pinned runtime and actual Host permissions.
2. Invoke that unchanged Guard through Root's trusted protected execution path against the canonical feature checkout, and read back `Guard PASS` for the exact action/ref before releasing the pinned Git Flow command.
3. Stop if the original Guard or its runtime provenance cannot be reproduced and verified. Do not use the feature-local changed Guard or a manual bypass.

This procedure adds no authority and does not replace the Work Order, proof, action, ref, WIP, or lock checks.

### Pinned CLI handoff

For an adopting Work Order, bind each consequential Git operation to the grant version, action, actor, target, expected pre-state and attempt ordinal in existing task evidence. Before or when releasing the command, record committed dispatch and consume its attempt and any dispatch-bound grant. Never record single-use Guard proof bytes. Guard PASS and operation dispatch are separate facts; preserve the existing Guard and proof protocol.

If the Guard refuses, the consequential Git command must not be released. A Guard refusal is not Git dispatch and does not itself consume the Git operation attempt or a dispatch-bound Git grant when positive evidence proves no command was released and no effect remains pending. Treat any single-use Guard proof according to the existing protocol; do not reuse it. Guard refusal does not itself authorize another Guard invocation or Git attempt. Follow the governing authority and terminal STOP rules.

Before an effect, verify applicable authority, remaining budget, Host, ownership, refs, WIP, locks and Guard predicates. An event prompts live readback; it grants no Git authority. A duplicate or delayed event does not create another operation identity. A verified completed publish is read back, never republished; a later authorized push is a distinct operation.

After a crash, continue an undispatched operation only when positive evidence proves no command was released and no actor or effect remains pending. A committed dispatch spends its attempt even if the command did not start. Reconcile completion read-only. Repeat a proven failed operation only with explicit retry authority, remaining budget and fresh checks. Unknown dispatch or Git completion is terminal STOP without redispatch. Matching refs alone do not prove the authorized actor or effect. No atomic or exactly-once guarantee is implied.

For NORMAL Source admission, before Writer Stage B, the Root selects only a known or approved absolute `git-flow-next` candidate, without broad filesystem traversal, and verifies its canonical realpath, regular non-symlink file identity, executable access, and literal `<absolute path> version` output exactly `2.1.0 (git-flow-next)`. The Root admission receipt records `CLI_PATH_VERIFIED`, the actual literal path, and the exact version output. Pass the literal verified path to the Writer. Never assume a Child inherits the Root's process environment.

**Bounded Homebrew candidate discovery (macOS).** For NORMAL Source admission, A Homebrew installation of package `git-flow-next` may expose the executable as `git-flow`, not `git-flow-next`. If no verified `GIT_FLOW_BIN` or already known absolute candidate is available, Root may inspect the fixed, known Homebrew candidate `/opt/homebrew/bin/git-flow` read-only; do not require a `git-flow-next`-named executable. Resolve its symlink to its canonical absolute target, then require that target to be a regular non-symlink executable file, that invoking the **canonical target path** with `version` returns exactly `2.1.0 (git-flow-next)`, and that the existing task/Host/CLI provenance gates pass. Record the verified literal target path in `CLI_PATH_VERIFIED`, pass it to Writer, and have Writer independently reverify and bind `GIT_FLOW_BIN` for its own guarded commands. A missing path, broken link, wrong version, denied executable access, or unverifiable target remains STOP. No PATH-only trust, broad filesystem traversal, install/download, global PATH or Host config change, legacy CLI substitution, or admission-guard bypass.

For NORMAL Source admission, establish the Writer's actual permission. The Writer independently rechecks the same path and literal version output exactly `2.1.0 (git-flow-next)` before Stage B PASS. The Writer records its path and version readback in the Stage B receipt before PASS. It explicitly binds that path in its own scoped command environment and uses it for every guarded start or publish. An unset or unverified path, wrong version, legacy `git-flow` alias, or PATH-only lookup blocks Stage B and mutation. Reverify after a material Host or file change; reuse evidence only while executable, configuration and Host remain unchanged. Do not install or download a CLI or change global `PATH` or configuration to resolve missing provenance.

**NORMAL remote process environment.** Preserve the actual verified Host-managed network and authentication environment for remote readiness, Guard and Git delivery processes. Do not use blanket `env -i` or reconstruct an environment that discards required Host transport context. Apply only necessary verified executable and command-scoped overrides.

Retain all existing executable provenance, effective Git configuration, Host permission, secret protection and Guard requirements. This rule does not modify the restricted local probe environment or Recovery-specific execution boundaries.

### Exact root .env path metadata

Ordinary Git status may show the exact root entry `!! .env`. This is path metadata and does not require a STOP or an incident report. Preserve the file in place. This Git Guard remains metadata-only: it must not open, read, print, log, hash, copy, move, modify, delete, or disclose contents. Separately authorized local development tools may read the exact root `.env`; that exception does not expand Guard behavior or permit content disclosure or mutation.

The guard accepts this entry only when the command runs at the canonical repository root and the root `.env` is a regular non-symlink file whose realpath is exact, whose owner UID matches the process, whose link count is one, and whose mode has no group or other write bits. Two consecutive `lstat` metadata snapshots must match for device, inode, size, timestamps, owner, link count, and mode. The check reads metadata only. A missing, unstable, non-regular, symlinked, non-canonical, or non-owner-controlled file remains rejected. The exact root entry is accepted without a per-task Founder attestation or invocation flag.

Every ignored or untracked path outside the existing preserved WIP allowlists remains rejected, including `.env` variants such as `.env.local` or `.env.production`, nested paths, and other unpreserved ignored roots. The existing exact `AGENTS.md` and `CLAUDE.md` untracked files and standard generated roots listed above remain preserved. Any additional non-allowlisted status entry, tracked modification, origin/ref/upstream mismatch, Git lock, extra worktree, or other admission violation remains a STOP condition.

For Agent-operated guarded CLI delivery: Set `GIT_FLOW_BIN` to the verified absolute path in the current Child's shell and explicitly include it in each guarded command environment. Run `"$GIT_FLOW_BIN"` directly; do not rely on a shell `git flow` alias, PATH resolution, or inherited process environment. Confirm the version before use. Run the admission guard before each start or publish. Configure a local repository only after `dev` is protected:

The following block is a command-order sketch, not a standalone or copy-paste shell script. The proof-bearing Guard calls are deliberately incomplete: use the Native process API below to pass in-memory proof only through stdin. Do not invoke a displayed proof Guard line from a shell or put proof bytes in a tool call, argv, environment, output, log, file, history, or GitHub.

```bash
export GIT_FLOW_BIN=/absolute/path/to/pinned/git-flow
"$GIT_FLOW_BIN" version # must report 2.1.0 (git-flow-next)
"$GIT_FLOW_BIN" init --local --main=main --develop=dev --no-create-branches --defaults

NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts start feature
GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" feature start <name> --no-fetch --no-worktree
# Use the Native process API for proof input.
NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts publish feature && GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" feature publish

NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts start release
GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" release start <name> --no-fetch --no-worktree
# Use the Native process API for proof input.
NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts publish release && GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" release publish

NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts start hotfix
GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" hotfix start <name> --no-fetch --no-worktree
# Use the Native process API for proof input.
NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts publish hotfix && GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" hotfix publish
```
For the applicable Agent-operated guarded Git Flow route, these proof-bearing Guard commands consume one in-memory serialization from the Writer's stdin bridge. An absent or invalid proof fails closed and `&&` prevents the Git Flow effect. For a later push, use the same Native process API with `admission.ts push <kind>`, then the explicit ordinary non-force command below.

Open a feature PR to `dev` and a release or hotfix PR to `main`. After a Founder-merged release or hotfix, sync only its reviewed changes back to `dev` through a separate PR. Do not assume a hotfix fixture proves release PR acceptance.

The Git Flow `publish` command creates the remote topic branch and refuses if it already exists. For later commits on that published branch under the applicable Agent-operated guarded Git Flow route, rerun the distinct `push` admission guard with fresh per-H proof, then use an explicit ordinary non-force push to canonical `origin`, with the refspec `HEAD:refs/heads/<current branch>`, `--no-follow-tags`, and `--recurse-submodules=no`. The guard rejects multiple or rewritten push URLs, mirror mode, configured push refspecs, and push settings that widen or force the effect. Never invoke Git Flow publish twice on one feature branch.

### Task mode and proof input

For the applicable committed-candidate or legacy Guard protocol, Root supplies `task_scope=SOURCE|NON_SOURCE` and the exact mode from the admitted Founder-approved Work Order. The unchanged Guard protocol accepts three enum values: `MANDATORY_PRE_PUBLISH`, `PR_FIRST_FINAL_HEAD`, and `PRE_PUBLISH_CANDIDATE_PILOT`. The latter two remain compatibility values for explicitly authorized pre-activation Source work, not options for newly approved Source tasks. The [lifecycle authority boundary](../../../docs/specs/execution-lifecycle.md#authority-and-compatibility-boundary) owns policy selection. No environment, branch, receipt, Issue header, same-account comment or default may select authority. A Source release/hotfix is not a `NON_SOURCE` bypass.

The `harness-maintenance` profile is an eligible execution capability only when the Founder-selected profile and actual Host permissions are independently verified. The profile label, a candidate, or this Skill grants no task authority. NORMAL maintenance-profile work requires a fresh Founder-approved NORMAL `SOURCE` Work Order selecting `MANDATORY_PRE_PUBLISH`, with an exact path and staging manifest, one Writer, a distinct independent Reviewer, approved effects, and a finite same-Writer correction budget. Root remains controller-only; the existing NORMAL admission and lifecycle gates apply. Recovery follows its separate exact grant and lightweight admission.

### Recovery operator-specific delivery

Apply the lifecycle contract and the exact Work Order before selecting an operator.

For Agent-operated Recovery Git effects, retain the existing protected Runner, matching Guard, independently verified executable provenance, supported Native request transport, in-memory proof protocol and all current effect predicates.

The repair-only Writer does not need Git delivery capability for effects assigned to another operator. This does not waive the integrity or permissions required for any observation or operation the Writer actually performs.

For expressly authorized Founder-personal delivery under the activated Recovery contract, the Founder personally performs the named effects using a legitimate existing operator route. No Agent executes or indirectly reroutes a denied operation through this provision.

Separate route eligibility, Work Order definition and effect admission. Before approving a Founder-personal route, establish that the applicable protected policy permits the proposed operator and route without circumventing an actual denial. In the exact Work Order identify the named effects, lawful available verification method, operator and finite bounds. Approval authorizes only the defined operation conditional on its applicable safety predicates; it does not certify future observations or release an effect. Obtain current evidence when the relevant observation or effect can actually be admitted. No additional approval layer is required for unchanged authorized operations.

Use the existing verification and effect contract according to the actual route:

| Boundary | Applicable evidence |
| --- | --- |
| Route eligibility / Work Order | Existing lawful route, named operator and effects, verification method and safety/authority bounds. If a required method is known unavailable, do not select it. |
| Before an observation or executable invocation | Actual permission and integrity of the selected executable/route under the applicable observation or delivery requirements. Agent Runner stdin and its Guard proof protocol apply only when invoking that route. |
| Immediately before each canonical Git effect | Exact grant/attempt, current custody and resolved dispatch, repository and effective remote, one checkout/worktree, exact ref/base/HEAD and applicable ancestry, WIP/locks/protected data, selected operator permission, relevant configuration and predicted effects; non-force behavior. |
| Start or exact reuse | Authorized branch and base, absent topic or verified exact reusable topic, permitted path/ref effects, no unexpected fetch or worktree creation; read back actual branch, HEAD and WIP. |
| Stage / commit | Valid independent frozen-patch review, exact parent/path/mode/blob identity, staged manifest and safe index/configuration; verify staged identity before commit and resulting identity afterward. |
| Publish / push | Exact authorized reviewed commit, remote topic/upstream, expected fetch/ref/object effects where applicable, safe configuration/hooks/filters and fast-forward ancestry; read back remote HEAD and PR identity. |
| Final acceptance / activation / release | Independent exact-H final review, exact-H App15368 check and current-base integration before Founder-only merge; actual M and exact-M check before activation or separately authorized checkout release. |

The invoking operator verifies applicable executable identity and trusted provenance under the existing protected requirements for the actual invocation. Reuse trustworthy unchanged evidence; a version, pathname, local hash, self-attestation or prior Guard verdict alone does not establish trust. Use current attributable observations; configuration, hooks, filters, fetch and index predicates apply when material to the proposed operation. Preserve all safety outcomes of the existing delivery contract, including protected WIP/data and exact reviewed-content identity.

An authorized Founder-personal operation that does not use the Agent Runner does not require Native stdin, serialized Guard proof, or a fabricated Guard PASS. It still requires positive applicable safety evidence and pre-effect verification. If the method is not lawfully available or evidence cannot be obtained, block the affected operation; no automatic fallback, escalation, retry or candidate self-authorization.

Verify the reviewed patch-to-commit identity before publication. Reconcile every consequential dispatch and result under the existing lifecycle contract.

A prospective Founder-personal route does not establish emergency eligibility for delivering this amendment under the current protected policy.

### Recovery fixed-operation delivery

This route applies to Agent-operated Recovery effects and non-adopting Recovery as applicable under the [Recovery contract](../../../docs/specs/execution-lifecycle.md#harness-recovery). This route applies only after the protected Recovery implementation is active and the exact Work Order permits the named effect. Root reconciles the live Founder grant, prior dispatches, Reviewer identity and review, Host provenance, and exact checkout state. The exclusive Writer independently checks those facts and the current operation binding. A request, path, profile, self-declared reference, non-denial, or Guard PASS does not authenticate an actor or grant authority. This is procedural trust, not atomic consumption or same-user tamper resistance.

The fixed Runner accepts one canonical JSON request on stdin and no command-line arguments. Its fields are `operation`, `topic`, `manifest`, `parent`, `patch_fingerprint`, `expected_commitment`, `writer_ref`, `reviewer_ref`, `grant_ref`, `operation_ref`, `dispatch_ref`, `known_consumed`, `guard_blob`, `runner_blob`, `node_sha256`, `git_sha256`, and `flow_sha256`. Values are bounded selectors, evidence references, and opaque commitments; they are not serialized Guard proof. Root and Writer independently reconcile the references and expected commitment before dispatch. The latter binds the exact operation and observed state, including current checkout and index for stage/commit. The reviewed patch fingerprint binds the parent and sorted path, mode, and raw Git blob ID. A changed patch or material input requires fresh checks and review.

Only `START_FEATURE`, `STAGE_COMMIT`, `PUBLISH_FEATURE`, and `PUSH_FEATURE` are supported. `START_FEATURE` either starts the exact unoccupied topic from current `dev` or verifies an exact no-effect reuse. `STAGE_COMMIT` requires the independently reviewed literal manifest, verifies unchanged parent and worktree, stages only those paths, revalidates the staged mode/blob set and patch fingerprint before one commit, and reads back parent, complete changed paths, blobs, and preserved status. The same pre-stage transition commitment must still match after staging: checkout identity, branch, parent, refs, relevant configuration and nonmanifest status must not change. Publish requires the absent topic; push requires the matching upstream and fast-forward ancestry. Both read back remote HEAD and upstream. No arbitrary executable, option, command, URL, or shell is accepted. Record committed dispatch before releasing the Runner. A failure after dispatch may leave a partial effect: preserve actual state, reconcile read-only, and never redispatch an unknown or consumed operation.

Pinned Git Flow publish itself runs `git fetch origin` before its push and may continue to push even after a fetch error. Its authorized expected effects must include the resulting permitted remote-tracking refs, `FETCH_HEAD`, and object writes. Verify the singular canonical fetch mapping and actual ref inventory before dispatch; stop if the exact Work Order does not approve the resulting effects. The Runner refuses unexpected Git Flow diagnostics and verifies fresh `FETCH_HEAD` metadata and the exact pre-fetch branch/OID inventory, even when tracking refs were already current. The Runner pins no tag auto-follow, pruning, recursive submodule fetch, automatic maintenance, or commit-graph write for that child, and the Guard refuses widening local configuration and Git Flow hooks. `START_FEATURE` uses the explicit `dev` startpoint and `--no-fetch`; publish suppresses configured push options. Fixture-only local remotes do not authorize a canonical fetch during bootstrap.

The Runner selects Node, Git, and pinned Git Flow from the independently verified Host route, rechecks their byte identities, verifies its adjacent protected Guard and its own bytes, and constructs the Guard proof in memory. The Guard independently rereads the observed commitment and receives proof only through `spawnSync` stdin. Proof bytes never enter a tool call, argv, environment, file, log, or GitHub. The Writer supplies the nonsecret request through the supported Native process interface. The Runner and Guard refuse unsafe Git environment, configuration, hooks, filters, partial-clone state and unsupported index or path states; a denied or unavailable Host route is STOP, not permission to change Host configuration. Canonical HTTPS transport and its authentication require separately verified, authorized Native evidence; fixture transport is not that evidence.

Self-edit delivery requires the immutable pre-edit protected Runner and Guard with their complete verified import closure, never the changed candidate. If that route is unavailable, only a separately authorized Founder may use the applicable Founder-personal route in the [Recovery contract](../../../docs/specs/execution-lifecycle.md#harness-recovery). PR operations use an actually available authorized GitHub Connector, verify repository/base/head and an existing matching PR before creating one, then read it back. Changed head or base invalidates dependent review and CI evidence. Founder alone merges after exact-head App15368 PASS, independent final review and positive current-base integration; exact merge SHA and check precede any separately authorized checkout release. Fixture success cannot establish Native operational acceptance. An expressly adopting future Founder-personal route follows the [Recovery contract](../../../docs/specs/execution-lifecycle.md#harness-recovery) and Recovery operator-specific delivery above only after lawful activation; no candidate self-authorization.

For the applicable committed-candidate or legacy route, before staging or committing a candidate, verify and record the exact authorized path set; the Writer's identity, task authority and provenance; the selected Host and permissions; checkout custody, WIP, locks, and pending effects; and the permitted operation. Stage only that manifest, read back the staged diff, and bind the resulting candidate to its exact tree and approved scope. A changed candidate invalidates dependent checks and review. Each permitted correction stays with the original Writer, within the Work Order's budget, and receives fresh applicable checks and independent review. Staging or committing a candidate does not authorize Publish or Push. Expressly adopting Recovery uses the Spec's frozen-patch identity and applicable Runner requirements.

For the applicable committed-candidate or legacy route: For a candidate-required operation, Root hands the Writer its independently verified Reviewer verdict, `ROOT_PROVENANCE_VERIFIED`, and the evidence fields bound to exact Hn and material inputs through the Native task context. The Writer independently checks those bindings against the admitted Work Order and current candidate, then serializes the single-use JSON proof in memory. Invoke the unchanged Guard with a native process API such as `spawnSync`, placing the proof only in the process `input` field; argv contains only the Guard action and kind. Do not paste serialized proof into a tool call, shell, argv, environment, output, log, file, history, or GitHub. Read back only the exit status and bounded Guard result. For an authorized pre-activation legacy operation, Root supplies the exact task-mode evidence without claiming a candidate verdict. Missing or mismatched evidence stops the effect; protocol compatibility is not a fallback. The Guard rejects absent, oversized, malformed, duplicate-key, unknown-field, unsupported-mode, wrong-action/kind, stale-H/tree/base/merge-base/diff, and remote/upstream-mismatched proofs before the effect. It checks data consistency; a `ROOT_PROVENANCE_VERIFIED` field is not cryptographic Reviewer authentication. `start` remains proof-free and retains its existing protected-base guard. Expressly adopting Recovery uses the Spec's frozen-patch identity and applicable Runner requirements.

At the effect boundary Root reads live protected-base and topic refs; the Guard also reads live remote refs and current local HEAD/tree/merge-base/diff metadata with `GIT_OPTIONAL_LOCKS=0`. First publish requires the topic ref absent. Later `push` requires the matching `origin/<branch>` upstream and safe remote ancestry; a new H requires new proof. These are procedural checks with a Guard-to-Git TOCTOU window. Direct `git push` remains technically possible outside the Guard; this is not OS- or Git-server enforcement.

For Agent-operated maintenance-profile delivery, Publish and every Push require an actual PASS from the matching protected Guard and a separately verified positive Native execution route for that exact actor, action, executable, ref, and pre-state. Fail closed if the legitimate route is unavailable or unverified. A proof payload, profile setting, spoofed identity, missing denial, or `NOT_DENIED` classification is not route authentication or permission; do not use raw Git or an alternate unverified path. The Hook denies recognizable direct status and default index-to-working-tree diff observations on its covered Bash surface, including path-limited and compound forms. It does not automatically deny other reads or direct mutations, including stage, commit, ref changes, publish, and push. Unsupported syntax and other tool surfaces remain outside that coverage; silence or a non-denial grants no authority. The snapshot supplies index digest, WIP, refs, branch, HEAD, upstream, worktrees, locks and operation markers, but not the staged patch or complete staged path/mode/blob list; changed-paths supplies names only. Inspect the actual staged diff and entries before commit, and full immutable-revision content and mode/blob evidence for candidate review. The current Guard remains unchanged, and no universal Host enforcement is claimed. Before operational acceptance, the positive route and isolated-fixture spoof-negative behavior require separate authorized evidence; until then, agent delivery remains `NOT_VERIFIED` outside proven coverage.

## Finish boundary

Finish work through a reviewed GitHub pull request. Do not run a Git Flow finish command against protected `dev` or `main`. Do not force-push, delete protected refs, rebase shared refs, or bypass the required `check`.

If any admission fact is unknown, stop and report the missing evidence. Continue only after the exact ref, owner, WIP, CI, and review state are read back.

#### Post-Founder-merge checkout release (one physical checkout)

A GitHub PR readback confirming the Founder merge marks `PR_MERGED`; it does **not** imply that the local checkout was released. For a merged `feature/* -> dev` PR, complete the local release as part of the normal after-finish handoff when an authorized operator is available, or at the beginning of the next task's acquisition **before** starting any new feature. Do not delay acknowledgement of the successful PR merge or create another approval checkpoint merely to report the local state.

**Owner and preauthorization:** Founder/local operator owns postmerge checkout
mutation by default. For a new `feature/* -> dev` Source task, include the
following bounded clause in its original Founder Source-approval work order
and verify that the Founder explicitly approved it at task admission:
"For this authorized objective and its resulting feature PR to protected
`dev`, I additionally preauthorize exactly one safe post-Founder-merge
local checkout release by one separately admitted exclusive native Child
in the same physical checkout. This permission becomes usable only after
the Founder merge and required exact-merge-SHA checks are verified and
origin/ref/ownership/locks, all tracked/untracked/ignored/generated WIP,
and a safe switch plus fast-forward-only `dev` transition are freshly
verified. Root stays read-only; the prior Writer does not silently retain
ownership. STOP without mutation on missing evidence or unsafe state.
The grant ends on one recorded PASS or STOP and cannot authorize Source
changes, protected merge, deployment, additional checkout or cleanup."
A valid Founder approval containing this clause covers the conditional
postmerge maintenance; do not request a second Founder approval solely
to repeat it after the merge. Verify the clause at original task admission,
not first during postmerge release. Its absence is **not** implicit
permission: retain Founder/local operator ownership, or obtain specific
Founder authority; never treat an Issue link, Skill, prior Child or
successful PR merge as Child mutation authorization. Root may only inspect
and hand off; a new/reused Child must independently prove exclusive
maintenance ownership before acting.

Use [Checkout release](../../../docs/engineering/executor/checkout-release.md) for current custody, minimum effects, and attributable readback under the exact unused grant. Keep the existing limits on any separately authorized D grant. Its `PRE_COMMIT_HOLD` requires proof of zero Git dispatch and no pending effect, including fetch, and permits only one fresh readmission on the unchanged grant, target, effects, Host, owner, and WIP. A second failure, current interference, actual unsafe state, uncertain dispatch, or outstanding work blocks reuse. Verified no-op, terminal PASS and terminal STOP consume the one-shot. No later matching ref can prove an unaccounted effect.

For `release/*` or `hotfix/* -> main`, verify the Founder main merge independently; **do not** infer that dev contains those changes. Preserve the separately reviewed `main -> dev` sync PR boundary where applicable. A future feature starts from live protected `dev` only after that task's valid admission. STOP on unmerged/uncertain PR, wrong origin/ref/owner, WIP or lock conflict, divergent `dev` (non-FF), or unverified protection; report the exact blocker without destructive repair.

`READY_FOR_NEXT_TASK` is **not** conferred by checkout release. The next task independently verifies its Issue/authorization, Node pin, repository-local PStack Host provenance, Cloudflare/local-data boundaries and normal admission. Do not add a second readiness ceremony.
