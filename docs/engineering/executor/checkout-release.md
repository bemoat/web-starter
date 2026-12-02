<!-- BEGIN:executor-guide:L2:checkout-release -->
## Checkout release

Apply the [Shared Safety Kernel](../executor-guide.md#shared-safety-kernel) before checkout-only maintenance observations or effects. Use this procedure for checkout-only `NON_SOURCE` postmerge maintenance under an exact unused, objective-specific grant. Verify the Founder merge, actual merge SHA M, and [required CI evidence](../../specs/execution-lifecycle.md#required-ci-evidence) on M before admitting a Maintenance Child. Common Host, ownership, ref, WIP, and lock checks apply. Source PStack Stage A/B, the AC ledger, the Git Delivery Guard, and candidate review have no trigger for this operation.

For an adopting Work Order, a verified Founder merge of the exact PR triggers inspection of actual merge SHA M; it does not permit checkout mutation. If exact-M CI is pending, WAIT only while the original grant expressly permits nonterminal waiting, remains valid and unused, and positive evidence proves no command was dispatched. Wrong-M or synthetic evidence cannot qualify. Resume after live readback and fresh admission; never convert Resume to Retry.

### Current custody

Root obtains either of these handoffs, accounts for all current task-relevant effects, and explicitly assigns one exclusive Maintenance Child against the current checkout, ref and WIP.

- The outgoing Writer provides an attributable release with their last operation, its result, and an accounting of released commands and pending effects.
- The Founder accounts for and quiesces the relevant Desktop tasks and operator-controlled Writers and confirms that no consequential commands remain pending. Root positively corroborates the current task, custody, and command state from attributable task and command information actually available, following the Git Delivery Skill. An open Terminal UI, Codex GUI inspection, or pre-attached Terminal session is not required; in an uncontested fresh opening supported by positive Founder/Root accounting, the absence of optional UI observations alone does not establish a pending command. A competing Writer, pending or unresolved consequential dispatch, incompatible Host capability, conflicting task or checkout facts, or missing positive custody/effect accounting blocks release. If earlier actor identity remains unavailable, record `HISTORICAL_ACTOR=NOT_VERIFIED` while retaining positive evidence for the present handoff.

Idle chat, clean status, and no lock are insufficient by themselves. A competing Writer, pending consequential effect, unresolved dispatch, unexplained current-window drift, or missing positive current custody blocks release. Historical reflog and timestamp observations do not identify an operator or establish current interference.

### Choose and verify the minimum effect

After the Work Order's live protected ref is verified at M, read actual Host permissions, checkout and effective origin, one worktree, branch and ref identities, and tracked, staged, untracked, ignored, generated and editor-visible WIP. Require positive ownership and preservation of WIP, a clean index and tracked worktree, safe predicted path effects and fast-forward ancestry. Check destination paths against ignored and untracked paths before switch and fast-forward. Do not overwrite them. Bind the evidence to the exact authorized actor, grant, checkout and target.

Use the Git Delivery Skill's `snapshot` and `release-step` observations with the independently verified `NMPH_BASE_REF` to compare concrete current Git state and get the next candidate step. Root supplies the verified protected ref, custody route, clear dispatch accounting and exact M. The step is an observation. Root still verifies the separate Host, authorization, exact-M CI, expected feature branch, WIP, and remote facts and performs the immediate pre-effect check before releasing each applicable command. The existing `FETCH_DEV`, `SWITCH_DEV` and `FAST_FORWARD_DEV` result names mean the selected protected base; they do not select `dev`.

| Current evidence | Next authorized step |
| --- | --- |
| Already on the selected base with HEAD, local base and tracking base equal to M | Verify `PASS / NO_OP` without dispatch. |
| Authorized feature checked out, with local and tracking base equal to M | One safe `git switch --no-overwrite-ignore` to the selected local base. |
| Tracking base trails M | Verify positive ancestry from local and tracking base to M, including independently observed remote ancestry if M is unavailable locally. Fetch only the exact verified M to the selected `refs/remotes/origin/<base>` with an explicit non-force refspec, no implicit ref mapping, no tags, no pruning, no submodule recursion, and no extra ref or worktree effects. Read back tracking and live protection before proceeding. |
| Tracking base equals M and local base trails M | If the authorized feature is checked out, switch safely to the selected local base after checking paths against the actual switch target. On that base, fast-forward only to verified M with `git merge --ff-only --no-overwrite-ignore <M>` after checking paths for that transition. |

Use only commands allowed by the grant. Stop before any effect whose authority, ancestry, exact target, locks, custody, or WIP preservation cannot be established. For each dispatched operation, record commitment, actor, exact command, result, and expected before/after refs and WIP. Recheck ownership, refs, relevant locks, protections, and preservation before the next operation. End on the selected base with HEAD, local base and tracking base equal to M, one worktree, intended WIP intact, and the old feature ref retained. Record `PASS` only with attributable completion or verified no-op.

Terminal PASS or STOP consumes the one-shot. If dispatch or its result is uncertain, reconcile read-only and STOP without replay or inferred PASS, even when the refs later match. Use a pre-dispatch HOLD only when the exact grant allows it and attributable evidence establishes that no effect was released or remains pending. Preserve the existing bounded pre-commit hold for already authorized D grants. No reset, stash, clean, force, branch deletion/pruning, Git Flow finish, extra worktree, or substituted target is part of release.
<!-- END:executor-guide:L2:checkout-release -->
