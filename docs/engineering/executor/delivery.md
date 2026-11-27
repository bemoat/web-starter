<!-- BEGIN:executor-guide:L2:delivery -->
## Delivery

Read before a guarded Git Flow start or publish, PR delivery, or final delivery readback. The [Git Delivery Skill](../../../.agents/skills/git-delivery/SKILL.md) owns the pinned CLI, admission guard, and canonical command HOW. Use only its approved absolute executable and guard; no PATH-only trust, aliases, installation, Host changes, force push, shared-ref rebase, branch deletion, or Git Flow finish against protected `dev`/`main`.

### Start and source gate

Before Stage B, Root verifies and hands off the pinned absolute Git Flow path under the [CLI procedure](../../../.agents/skills/git-delivery/SKILL.md#pinned-cli-handoff). Record `CLI_PATH_NOT_VERIFIED` if selection fails. Stage B includes the Writer's independent verification. Reuse that evidence at the Guard while its dependencies remain current.

Before every checkout transition—including feature start, conditional acquisition, and postmerge release—compare expected tracked-path replacements with actual Host capability and the Work Order. Stop before the transition if any path may be unsafe. Read back command errors, branch, HEAD, status, and tracked-path effects; zero exit alone does not prove success.

For each start, first publish or later push, set `GIT_FLOW_BIN` in that command's environment, invoke `"$GIT_FLOW_BIN"`, and run the matching admission guard immediately before it. A feature starts only from verified protected `dev` using `--no-fetch --no-worktree`. For a Source task, the sequence is `STAGE_B_PASS → PINNED_GUARD_START_PASS → GIT_FLOW_FEATURE_START_PASS → EXPECTED_FEATURE_REF+BASE+HEAD_VERIFIED → SOURCE_MUTATION_ALLOWED → FIRST_SOURCE_EDIT`. Root validates the start readback and acknowledges the logical Source gate. It is procedural, not an OS or editor barrier. Verify command result, branch, HEAD, status, and expected path effects; zero exit alone is insufficient.

An exact Work Order may expressly adopt an existing topic branch with attributable provenance for its original guarded start. In that case, do not replay start: keep fresh Stage B, verify the original start record and current protected base, topic ref/upstream, branch, HEAD/tree, custody, WIP and locks, then obtain Root's `SOURCE_MUTATION_ALLOWED` before the first edit. This is specific to the adopted existing topic, not a general resume or Guard waiver.

### First publish, PR, and later pushes

New NORMAL Source work uses `MANDATORY_PRE_PUBLISH`. Before the Guard, Root verifies required local test PASS evidence, immutable Hn, distinct Reviewer PASS, identity and provenance. Missing, failing, stale or unobservable required evidence blocks Publish/Push under the [governing disposition](admission.md#host-owner-and-checkout). Pre-activation Work Orders retain their exact approved delivery requirements.

On an unpublished authorized feature, run the matching publish guard, then one pinned `git-flow feature publish`. This first publish creates the remote topic ref. Read back the remote branch, correct `origin` upstream, and pushed immutable H before creating the actual PR to protected `dev`. Read back PR number, base, H, required check, and review state after PR creation; a pending check is not PASS. Never invoke Git Flow publish again on this already-published branch.

At every Publish/Push boundary, Root refreshes live protected-base and topic-ref evidence. Reuse verified candidate review, test and provenance receipts only while Hn/tree/Bn/Gn, complete diff, scope and material inputs match. The Writer receives Root-verified fields through Native task context, independently verifies their bindings and uses the matching Guard under the [proof transport procedure](../../../.agents/skills/git-delivery/SKILL.md#task-mode-and-proof-input). Missing, failing, stale or mismatched proof and changed remote or base block the effect. A grandfathered PR-first proof establishes exact pre-activation authority without claiming candidate review.

For an authorized correction, the same Writer reruns required tests after Q0 and commits new Hn. Obtain fresh independent Candidate Review PASS and Root verification where required. For every later push, verify current owner, Host, WIP, refs and locks as applicable. Run the distinct `push` Guard with fresh per-H proof, then use the explicit ordinary command `GIT_OPTIONAL_LOCKS=0 git push --no-follow-tags --recurse-submodules=no origin HEAD:refs/heads/<current branch>`. The remote is canonical `origin`; the refspec sends the checked-out H only to the current branch ref. Guard admission rejects effective URL rewrites or multiples, mirror mode, configured push refspecs, `pushRemote`, `remote.pushDefault`, tag following, and submodule recursion. The Guard-to-push boundary remains procedural and retains a TOCTOU window. Never call Git Flow publish a second time. Then read back the existing PR, current H/base, required check, and review. Any new H invalidates old-H CI, Reviewer, receipt, and current-base evidence; obtain the required fresh evidence.

### Final head and current base

Require App15368 `check=PASS` on exact immutable final PR HEAD, independent final-head review under [Review](review.md), and positive `INTEGRATION_CURRENT_PASS` against live protected Bcur/Gcur. Reuse receipts only for the identities and material inputs they cover. Changed H invalidates dependent receipts. Base drift withdraws readiness until integration passes and the independent Reviewer verifies review equivalence or performs a fresh review. No automatic rebase or ref switch.

Before Founder handoff, Root revalidates current H/base, full effective diff and review identity, exact-H check, current-base proof, blocking AC evidence, live ruleset, and task safety. Record the immutable final-H delivery receipt with exact identities, findings, verdict, actual Host/permissions, and Reviewer no-mutation proof. The Founder alone merges protected branches. After merge, verify exact M and App15368 `check=PASS` on M; any local release belongs to the separate [Checkout release](checkout-release.md) procedure and requires its own unused grant.
<!-- END:executor-guide:L2:delivery -->
