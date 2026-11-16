---
name: git-delivery
description: Use the pinned native Git Flow CLI for protected v2 delivery through GitHub pull requests.
---

# Git delivery

Use this Skill for the v2 `main` and `dev` delivery path. GitHub rulesets own remote protection. The pinned git-flow-next 2.1.0 CLI owns local branch naming and start or publish commands.

## Admission

Before any Git Flow start or publish, verify all of the following in the one canonical checkout:

- `origin` is `https://github.com/bemoat/web-starter-v2.git`.
- The checkout is the known workspace, has one physical Git worktree, and has no competing writer.
- No Git lock files are present.
- Positive task ownership is the active Root/Child assignment bound to the canonical checkout, ref, and WIP. A Git lock is separate evidence and never proves task ownership. **All Root/Child-controlled read-only Git probes**, including ad-hoc `git status --porcelain`, must explicitly use `GIT_OPTIONAL_LOCKS=0`. The pinned admission guard already does so. Serialize Git inspection and lock scans: finish each probe before starting a lock scan, and never run a Root/Child Git status probe concurrently with its own admission or pre-mutation lock scan. This setting limits optional index refresh; it is not a global lock guarantee and does not waive ref/owner/WIP checks.
- If a lock appears during admission, perform at most one immediate read-only rescan. Any positive scan **invalidates that specific admission**, with no Writer/maintenance mutation; do not mark it PASS. If the lock has disappeared, Root may perform **one fresh full admission** within the same Native Root session, after all controlled probes complete, with new lock/ref/ownership/Host/WIP evidence and no concurrent controlled Git probes. No polling loop, automatic repeated reattempt, lock deletion or actor attribution. A persistent/repeated lock, uncertain ownership/state, or any lock immediately before/during an authorized Git mutation remains `STOP`. If a one-shot has already reached terminal `STOP`, it is **CONSUMED** and must never be replayed by a fresh scan.
- Tracked, ignored, and generated WIP is identified and preserved. The known untracked `AGENTS.md` and `CLAUDE.md` files and standard generated directories are preserved; other untracked or ignored WIP stops admission.
- A feature or release starts from protected `dev`; a hotfix starts from protected `main`.
- Publish is allowed only for the matching `feature/*`, `release/*`, or `hotfix/*` branch.
- The current ref matches the command. Stop on a wrong ref, wrong origin, dirty unowned WIP, or an unexpected branch.

### Singleton Registry and Guard

`.agents/harness-policy.json` owns the meanings and values of `HP-GIT-001…005` and `HP-PRE-001`; `.agents/harness-policy.ts` is the validating parser and evaluator. The Guard pins the Registry and Adapter content blob IDs from the approved protected baseline in its trusted source and verifies the captured worktree bytes against those IDs before evaluation. This check is independent of local Git history, so shallow checkouts do not weaken provenance. The Adapter is loaded synchronously from the verified bytes with Node's built-in TypeScript stripper; imports and re-exports fail closed. The Guard passes observed configured origin, worktree, WIP, lock, and exact root `.env` metadata facts to `evaluatePolicy`; it does not maintain a second set of rule values or authorize from a declared version alone. A missing, altered, stale, conflicting, or unverified Registry/Adapter fails closed.

The Guard uses the Registry's Git-rule classification while preserving independent effective-URL, branch, upstream, ancestry, proof, Host, Founder, protected-data, and GitHub checks. `HP-PRE-001` classifies bounded scratch effects only; its `effectiveEffect` never authorizes a Git command. A policy `ALLOW` cannot override task authority or the Guard's existing action-specific checks.

### Guard self-edit delivery

When the task edits `admission.ts` or its trust loader, the feature-local Guard is not trusted to approve that same change. For the first publish and every later push, Root must:

1. Select the immutable pre-edit Guard from the exact protected `dev` SHA recorded for this task, then verify the protected SHA, Guard blob ID, complete import closure, pinned runtime and actual Host permissions.
2. Invoke that unchanged Guard through Root's trusted protected execution path against the canonical feature checkout, and read back `Guard PASS` for the exact action/ref before releasing the pinned Git Flow command.
3. Stop if the original Guard or its runtime provenance cannot be reproduced and verified. Do not use the feature-local changed Guard or a manual bypass.

This procedure adds no authority and does not replace the Work Order, proof, action, ref, WIP, or lock checks.

### Pinned CLI handoff

For an adopting Work Order, bind each consequential Git operation to the grant version, action, actor, target, expected pre-state and attempt ordinal in existing task evidence. Before or when releasing the command, record committed dispatch and consume its attempt and any dispatch-bound grant. Never record single-use Guard proof bytes. Guard PASS and operation dispatch are separate facts; preserve the existing Guard and proof protocol.

If the Guard refuses, the consequential Git command must not be released. A Guard refusal is not Git dispatch and does not itself consume the Git operation attempt or a dispatch-bound Git grant when positive evidence proves no command was released and no effect remains pending. Treat any single-use Guard proof according to the existing protocol; do not reuse it. Guard refusal does not itself authorize another Guard invocation or Git attempt. Follow the governing authority and terminal STOP rules.

Before an effect, verify applicable authority, remaining budget, Host, ownership, refs, WIP, locks and Guard predicates. An event prompts live readback; it grants no Git authority. A duplicate or delayed event does not create another operation identity. A verified completed publish is read back, never republished; a later authorized push is a distinct operation.

After a crash, continue an undispatched operation only when positive evidence proves no command was released and no actor or effect remains pending. A committed dispatch spends its attempt even if the command did not start. Reconcile completion read-only. Repeat a proven failed operation only with explicit retry authority, remaining budget and fresh checks. Unknown dispatch or Git completion is terminal STOP without redispatch. Matching refs alone do not prove the authorized actor or effect. No atomic or exactly-once guarantee is implied.

Before Writer Stage B, the Root selects only a known or approved absolute `git-flow-next` candidate, without broad filesystem traversal, and verifies its canonical realpath, regular non-symlink file identity, executable access, and literal `<absolute path> version` output exactly `2.1.0 (git-flow-next)`. The Root admission receipt records `CLI_PATH_VERIFIED`, the actual literal path, and the exact version output. Pass the literal verified path to the Writer. Never assume a Child inherits the Root's process environment.

**Bounded Homebrew candidate discovery (macOS).** A Homebrew installation of package `git-flow-next` may expose the executable as `git-flow`, not `git-flow-next`. If no verified `GIT_FLOW_BIN` or already known absolute candidate is available, Root may inspect the fixed, known Homebrew candidate `/opt/homebrew/bin/git-flow` read-only; do not require a `git-flow-next`-named executable. Resolve its symlink to its canonical absolute target, then require that target to be a regular non-symlink executable file, that invoking the **canonical target path** with `version` returns exactly `2.1.0 (git-flow-next)`, and that the existing task/Host/CLI provenance gates pass. Record the verified literal target path in `CLI_PATH_VERIFIED`, pass it to Writer, and have Writer independently reverify and bind `GIT_FLOW_BIN` for its own guarded commands. A missing path, broken link, wrong version, denied executable access, or unverifiable target remains STOP. No PATH-only trust, broad filesystem traversal, install/download, global PATH or Host config change, legacy CLI substitution, or admission-guard bypass.

The Writer independently rechecks the same path and literal version output exactly `2.1.0 (git-flow-next)` before Stage B PASS. The Writer records its path and version readback in the Stage B receipt before PASS. It explicitly binds that path in its own scoped command environment and uses it for every guarded start or publish. An unset or unverified path, wrong version, legacy `git-flow` alias, or PATH-only lookup blocks Stage B and mutation. Reverify after a material Host or file change; reuse only unchanged valid evidence. Do not install or download a CLI or change global `PATH` or configuration to resolve missing provenance.

### Exact root .env path metadata

Ordinary Git status may show the exact root entry `!! .env`. This is path metadata and does not require a STOP or an incident report. Preserve the file in place. This Git Guard remains metadata-only: it must not open, read, print, log, hash, copy, move, modify, delete, or disclose contents. Separately authorized local development tools may read the exact root `.env`; that exception does not expand Guard behavior or permit content disclosure or mutation.

The guard accepts this entry only when the command runs at the canonical repository root and the root `.env` is a regular non-symlink file whose realpath is exact, whose owner UID matches the process, whose link count is one, and whose mode has no group or other write bits. Two consecutive `lstat` metadata snapshots must match for device, inode, size, timestamps, owner, link count, and mode. The check reads metadata only. A missing, unstable, non-regular, symlinked, non-canonical, or non-owner-controlled file remains rejected. The exact root entry is accepted without a per-task Founder attestation or invocation flag.

Every ignored or untracked path outside the existing preserved WIP allowlists remains rejected, including `.env` variants such as `.env.local` or `.env.production`, nested paths, and other unpreserved ignored roots. The existing exact `AGENTS.md` and `CLAUDE.md` untracked files and standard generated roots listed above remain preserved. Any additional non-allowlisted status entry, tracked modification, origin/ref/upstream mismatch, Git lock, extra worktree, or other admission violation remains a STOP condition.

Set `GIT_FLOW_BIN` to the verified absolute path in the current Child's shell and explicitly include it in each guarded command environment. Run `"$GIT_FLOW_BIN"` directly; do not rely on a shell `git flow` alias, PATH resolution, or inherited process environment. Confirm the version before use. Run the admission guard before each start or publish. Configure a local repository only after `dev` is protected:

The following block is a command-order sketch, not a standalone or copy-paste shell script. For each publish Guard invocation, Root supplies the exact single-use proof bytes directly to that process's stdin. The Guard waits for those bytes; the effect command is dispatched only after that Guard returns PASS. Do not run a displayed publish Guard line by itself without Root's proof input.

```bash
export GIT_FLOW_BIN=/absolute/path/to/pinned/git-flow
"$GIT_FLOW_BIN" version # must report 2.1.0 (git-flow-next)
"$GIT_FLOW_BIN" init --local --main=main --develop=dev --no-create-branches --defaults

NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts start feature
GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" feature start <name> --no-fetch --no-worktree
# Root supplies proof bytes directly to this Guard's stdin.
NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts publish feature && GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" feature publish

NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts start release
GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" release start <name> --no-fetch --no-worktree
# Root supplies proof bytes directly to this Guard's stdin.
NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts publish release && GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" release publish

NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts start hotfix
GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" hotfix start <name> --no-fetch --no-worktree
# Root supplies proof bytes directly to this Guard's stdin.
NODE_OPTIONS=--no-deprecation node --import=tsx/esm .agents/skills/git-delivery/scripts/admission.ts publish hotfix && GIT_OPTIONAL_LOCKS=0 "$GIT_FLOW_BIN" hotfix publish
```
These proof-bearing Guard commands consume Root's JSON from stdin. An absent or invalid proof fails closed and `&&` prevents the Git Flow effect. Never store proof in a file or environment variable. For a later push, Root supplies fresh proof bytes on stdin to `admission.ts push <kind>`; then use the explicit ordinary non-force command below.

Open a feature PR to `dev` and a release or hotfix PR to `main`. After a Founder-merged release or hotfix, sync only its reviewed changes back to `dev` through a separate PR. Do not assume a hotfix fixture proves release PR acceptance.

The Git Flow `publish` command creates the remote topic branch and refuses if it already exists. For later commits on that published branch, rerun the distinct `push` admission guard with fresh per-H proof, then use an explicit ordinary non-force push to canonical `origin`, with the refspec `HEAD:refs/heads/<current branch>`, `--no-follow-tags`, and `--recurse-submodules=no`. The guard rejects multiple or rewritten push URLs, mirror mode, configured push refspecs, and push settings that widen or force the effect. Never invoke Git Flow publish twice on one feature branch.

### Task mode and proof input

Root supplies `task_scope=SOURCE|NON_SOURCE` and the exact mode from the admitted Founder-approved Work Order. The unchanged Guard protocol accepts three enum values: `MANDATORY_PRE_PUBLISH`, `PR_FIRST_FINAL_HEAD`, and `PRE_PUBLISH_CANDIDATE_PILOT`. The latter two remain compatibility values for explicitly authorized pre-activation Source work, not options for newly approved Source tasks. `AGENTS.md` and the lifecycle contract own policy selection. No environment, branch, receipt, Issue header, same-account comment or default may select authority. A Source release/hotfix is not a `NON_SOURCE` bypass.

For a candidate-required proof, Root supplies the independently verified Reviewer verdict and `ROOT_PROVENANCE_VERIFIED` bound to exact Hn and material inputs. For an authorized pre-activation legacy proof, Root supplies exact task-mode approval/provenance without claiming a candidate verdict. The Writer passes a single-use, secret-free JSON proof on stdin to the matching `admission.ts publish <kind>` Guard for first publish or `admission.ts push <kind>` Guard for a later ordinary push. Missing required evidence stops the effect; protocol compatibility is not a fallback. The Guard rejects absent, oversized, malformed, duplicate-key, unknown-field, unsupported-mode, wrong-action/kind, stale-H/tree/base/merge-base/diff, and remote/upstream-mismatched proofs before the effect. It checks data consistency; a `ROOT_PROVENANCE_VERIFIED` field is not cryptographic Reviewer authentication. Never persist proof, pass it in an environment flag, or publish it as a GitHub comment. `start` remains proof-free and retains its existing protected-base guard.

At the effect boundary Root reads live protected-base and topic refs; the Guard also reads live remote refs and current local HEAD/tree/merge-base/diff metadata with `GIT_OPTIONAL_LOCKS=0`. First publish requires the topic ref absent. Later `push` requires the matching `origin/<branch>` upstream and safe remote ancestry; a new H requires new proof. These are procedural checks with a Guard-to-Git TOCTOU window. Direct `git push` remains technically possible outside the Guard; this is not OS- or Git-server enforcement.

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

**Before touching Git:** verify the canonical origin/push URL, exact GitHub merged PR and destination, live protected destination ref, one physical checkout, no competing owner/writer, no locks, current branch/HEAD, local and remote refs, and tracked/untracked/**ignored/generated** WIP ownership. If any WIP would be lost/overwritten, is unowned/unknown, or cannot be verified, **STOP and preserve it**; clean tracked status alone is not enough.

**Historical event at fresh admission.** Classify an already completed Git/ref event predating a newly and separately Founder-authorized admission as `PRIOR_EVENT / FRESH_ADMISSION`. If the initiating process cannot be authenticated, retain `HISTORICAL_ACTOR=NOT_VERIFIED` and record the event/ref/time evidence. Git author identity and reflog labels are diagnostic metadata, not operator authentication. Uncertain attribution of that prior event alone is not a STOP when fresh task authority, an unused one-shot, positive exclusive Root/Child ownership, prior Writer release/no competing owner, stable live refs and safe ancestry, canonical origin/push/upstream, effective Host permissions and predicted tracked-path effects, one worktree, no locks, and owned/preserved tracked/staged/untracked/ignored/generated WIP all positively pass. Stable refs or absent locks alone never prove ownership. Preserve `.env` and original D1/WAL/SHM isolation.

**Current-window interference and reentry.** An unexpected ref, checkout, or ownership change after admission begins or during the authorized effect window is `CURRENT_INTERFERENCE / STOP` before the next Git effect, even when refs subsequently converge. Treat an event as expected only when positively established as the exact authorized own effect; matching SHAs, Git labels, stable readback, or absent locks are insufficient. Do not silently recover, relabel the event as prior history within the same attempt, or replay a consumed grant. After a terminal STOP, a separately Founder-authorized later reentry may classify that completed earlier event as `PRIOR_EVENT`, but only after an entirely fresh positive admission and conflict check. Earlier terminal PASS/STOP receipts remain unchanged, and each one-shot remains consumed.

**One-shot command commitment and pre-commit hold (prospective D grant only).** The existing Founder postmerge one-shot remains terminally consumed on a recorded PASS or STOP. For a separately approved, uniquely versioned D checkout-transition grant, nonterminal `PRE_COMMIT_HOLD` is permitted only when a read-only admission is invalidated before Root release/dispatch of any state-changing Git command, including fetch, and Root/Child command inventory, completion/no-pending-effect acknowledgments and before/after ref/lock/WIP readbacks positively establish no effect. This is not recorded as terminal STOP and never permits mutation on the invalidated admission. A single later complete re-admission requires unchanged exact grant/objective/target/effects/Host/owner/WIP and all fresh positive gates; any second failure, current interference, actual unsafe state, uncertain dispatch or outstanding/asynchronous work blocks reuse. The first Root dispatch/release commits the grant regardless of whether Child starts or a visible mutation occurs. Verified no-op consumes PASS; every committed terminal PASS/STOP consumes. Never reuse prior C/B or unrelated task grants or override terminal STOP wording.

For a verified merged `feature/* -> dev`, and only if the same checkout can safely transition: fetch current `origin/dev`, switch the existing checkout to local `dev`, and fast-forward **only** to the verified remote `dev` head (e.g. `git fetch origin dev`, `git switch dev`, `git merge --ff-only origin/dev`, with intervening verification). Re-read branch, HEAD versus live `origin/dev`, WIP and worktree count. Mark `LOCAL_CHECKOUT_RELEASED` only on successful readback. Retain the old local feature branch by default; a deleted remote upstream alone does not require local deletion, pruning or repair.

Never use `git flow finish`, reset, clean, stash/pop, force, branch `-D`, prune, an additional worktree, or deletion of ignored/generated state as housekeeping. Optional local branch deletion is **out of scope**, not a prerequisite; consider it later only on separate explicit request and proof the branch is fully integrated, unneeded and free of unreached work.

For `release/*` or `hotfix/* -> main`, verify the Founder main merge independently; **do not** infer that dev contains those changes. Preserve the separately reviewed `main -> dev` sync PR boundary where applicable. A future feature starts from live protected `dev` only after that task's valid admission. STOP on unmerged/uncertain PR, wrong origin/ref/owner, WIP or lock conflict, divergent `dev` (non-FF), or unverified protection; report the exact blocker without destructive repair.

`READY_FOR_NEXT_TASK` is **not** conferred by checkout release. The next task independently verifies its Issue/authorization, Node pin, repository-local PStack Host provenance, Cloudflare/local-data boundaries and normal admission. Do not add a second readiness ceremony.
