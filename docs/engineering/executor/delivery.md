<!-- BEGIN:executor-guide:L2:delivery -->
## Delivery

Read before a guarded Git Flow start or publish, PR delivery, or final delivery readback. The [Git Delivery Skill](../../../.agents/skills/git-delivery/SKILL.md) owns the pinned CLI, admission guard, and canonical command HOW. Use only its approved absolute executable and guard; no PATH-only trust, aliases, installation, Host changes, force push, shared-ref rebase, branch deletion, or Git Flow finish against protected `dev`/`main`.

### Start and source gate

Before Writer Stage B, Root selects a known/approved absolute Git Flow candidate without broad traversal and verifies canonical realpath, regular non-symlink identity, executable access, and exact `<absolute path> version` output `2.1.0 (git-flow-next)`. The Root admission receipt records `CLI_PATH_VERIFIED`, the literal path, and exact version output; on failure, record `CLI_PATH_NOT_VERIFIED`. Root passes the literal path to the Writer. The Writer independently verifies the same path/version before Stage B PASS, records its readback, and binds it as `GIT_FLOW_BIN` in its scoped shell. Wrong/missing version, alias, or PATH-only lookup blocks mutation.

Before every checkout transition—including feature start, conditional acquisition, and postmerge release—compare expected tracked-path replacements with actual Host capability and the Work Order. Stop before the transition if any path may be unsafe. Read back command errors, branch, HEAD, status, and tracked-path effects; zero exit alone does not prove success.

For each start, first publish or later push, set `GIT_FLOW_BIN` in that command's environment, invoke `"$GIT_FLOW_BIN"`, and run the matching admission guard immediately before it. A feature starts only from verified protected `dev` using `--no-fetch --no-worktree`. For a Source task, the sequence is `STAGE_B_PASS → PINNED_GUARD_START_PASS → GIT_FLOW_FEATURE_START_PASS → EXPECTED_FEATURE_REF+BASE+HEAD_VERIFIED → SOURCE_MUTATION_ALLOWED → FIRST_SOURCE_EDIT`. Root validates the start readback and acknowledges the logical Source gate. It is procedural, not an OS or editor barrier. Verify command result, branch, HEAD, status, and expected path effects; zero exit alone is insufficient.

### First publish, PR, and later pushes

On an unpublished authorized feature, run the matching publish guard, then one pinned `git-flow feature publish`. This first publish creates the remote topic ref. Read back the remote branch, correct `origin` upstream, and pushed immutable H before creating the actual PR to protected `dev`. Read back PR number, base, H, required check, and review state after PR creation; a pending check is not PASS. Never invoke Git Flow publish again on this already-published branch.

For `PRE_PUBLISH_CANDIDATE_PILOT` and activated `MANDATORY_PRE_PUBLISH`, Root refreshes live protected-base and topic-ref evidence at the effect boundary. It reconciles Hn/tree/Bn/Gn/diff/material-input identity, Reviewer report and native identities, then sends a single-use proof through the native session. Supply the structured proof on stdin to the existing `admission.ts publish <kind>` Guard; no proof file or GitHub comment is used. Missing/FAIL/stale/mismatched proof or changed remote/base denies before Git Flow. In `PR_FIRST_FINAL_HEAD`, only exact task-authority proof selects the legacy path; there is no guard default or inferred fallback.

For later same-Writer in-scope corrections, read the current owner, Host, WIP, refs, and locks as required; run the distinct `push` admission guard with fresh per-H proof, then use an ordinary non-force `git push` to the verified origin upstream. Never call Git Flow publish a second time. Then read back the existing PR, current H/base, required check, and review. Any new H invalidates old-H CI, Reviewer, receipt, and current-base evidence; obtain the required fresh evidence.

### Final head and current base

Require App15368 `check=PASS` on the exact immutable final PR HEAD, then the distinct independent Reviewer from [Review](review.md), and positive `INTEGRATION_CURRENT_PASS` against the live current protected base Bcur/Gcur. `dev` uses non-strict required-check integration freshness, so exact-H green CI alone does not prove current-base integration after base movement. On drift, withdraw readiness until review equivalence or a fresh independent review and current-base proof both pass. Do not automatically rebase or ref-switch.

Before Founder handoff, Root revalidates current H/base, full effective diff and review identity, exact-H check, current-base proof, blocking AC evidence, live ruleset, and task safety. Record the immutable final-H delivery receipt with exact identities, findings, verdict, actual Host/permissions, and Reviewer no-mutation proof. The Founder alone merges protected branches. After merge, verify exact M and App15368 `check=PASS` on M; any local release belongs to the separate [Checkout release](checkout-release.md) procedure and requires its own unused grant.
<!-- END:executor-guide:L2:delivery -->
