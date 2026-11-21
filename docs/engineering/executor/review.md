<!-- BEGIN:executor-guide:L2:review -->
## Review

Read before an explicitly authorized patch or candidate review, or the required independent final-HEAD review. A Reviewer is a distinct native Child, never the Writer. Review permission, metadata effects, exact base/head, and the allowed mode come from the live Founder-approved Work Order. The review procedure does not grant Source, Git, PR, merge, or Issue-comment permission.

Before review-triggered Git probes, read the [Git Delivery Skill](../../../.agents/skills/git-delivery/SKILL.md) for its serialized read-only probe and Host-aware no-mutation requirements.

### Verify local CI-parity claims

At candidate or authorized recovery patch review, independently derive the required checks from the CI workflow and the project scripts for the reviewed revision. Use the [Writer evidence inventory](implementation.md#local-ci-parity-evidence) to reconcile actual commands, effective configuration, toolchain and dependency inputs, fixture and Host identity, coverage, exit statuses, and material outputs or artifact assertions. Verify any claimed equivalence to CI and confirm that the evidence binds to the current HEAD and reviewed tree or patch fingerprint and came from authorized safe effects. The Reviewer inspects evidence read-only and does not dispatch effectful tests.

Refuse any claim based on stale or wrong HEAD, changed material inputs, or unauthorized or unsafe effects. Accept `LOCAL_CI_PARITY_PASS` only when every required check has verified passing evidence. Missing or unverifiable coverage leaves `LOCAL_CI_PARITY_NOT_VERIFIED`. `FOCUSED_TEST_PASS` alone establishes the scope of the focused run, and missing TypeScript evidence keeps the parity result unverified. Apply the Work Order's required local gates and keep the required exact final-HEAD CI, independent full-diff review, and current-base integration in force.

<!-- review:candidate -->
### Committed-candidate route

Use this procedure when the exact admitted Work Order requires candidate review under the canonical Source policy. Verify the mode and authority at admission; this procedure does not select them. The Writer must provide required authorized local test PASS evidence and immutable committed Hn. A genuinely distinct Reviewer inspects the complete committed Hn diff against Bn/Gn, relevant test oracles/fixtures, material Host inputs, actual permissions, native identity and before/after no-Source/test/generated/Git/database/data/PR-mutation evidence. Git probes are serialized and use `GIT_OPTIONAL_LOCKS=0`. Review uses actual Host permissions; `workspace-write` is not enforced read-only.

The candidate verdict is bound to exact Hn, tree, Bn/Gn, changed-path/mode/blob fingerprint, relevant material inputs and Host. Findings yield `PRE_PR_REVIEW_FAIL`; only the same Writer may make safe in-scope corrections, rerun authorized tests, commit a new Hn, and obtain fresh independent candidate review. No fixed retry count or hidden approval. Missing visibility, distinct identity, or no-mutation proof yields `NOT_VERIFIED`/HOLD. STOP before Publish/Push until the selected Work Order's required candidate verdict passes and Root verifies Reviewer identity, provenance, immutable Hn and authorized local test evidence. No automatic fallback to PR-first. Candidate PASS is never final PR-head `REVIEW_PASS`.

The Reviewer returns a bounded in-session report to Root; no Reviewer-authored Issue comment is required. Root independently reads the report and native Child identities/Host state, reconciles before/after no-mutation evidence, and establishes `ROOT_PROVENANCE_VERIFIED`. Root sends a single-use proof payload to the admitted Writer through the native session. The Writer supplies that secret-free structured payload on stdin to the existing Guard; do not store it in a file, pass an arbitrary environment `PASS` flag, or publish it to GitHub. The Guard verifies schema, IDs and current Git facts only; its provenance string cannot authenticate Reviewer identity. Root must refuse fabricated/self-declared evidence before dispatch.

For a pre-activation Work Order whose exact approved requirements omit candidate review, do not apply this candidate procedure retroactively. Root instead verifies its grandfathered authority and existing proof requirements through the same bounded transport. This compatibility claims no candidate PASS and does not exempt new Source tasks from the canonical policy.

<!-- review:final-head -->
### Independent immutable final-HEAD route

After PR creation and exact-H CI readback, independently inspect the actual immutable final PR HEAD and complete effective diff. Where candidate evidence is reused, independently verify its equivalence to the final PR HEAD across paths, blobs, modes, adopted AC baseline, and material oracle/fixture/Host inputs. Record Writer and Reviewer Child identities, actual Host and permissions, exact base/head SHAs, findings, verdict, and before/after evidence showing no Source, test, generated-output, Git, database, data, or PR mutation. For `workspace-write`, record `HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED` unless actual enforcement is evidenced. Read the canonical [Reviewer acceptance contract](../reviewer-acceptance.md) only at this final-HEAD trigger; its frozen adopted AC oracles, classifications, evidence, refusal, and receipt rules remain the sole per-AC authority. Do not add a second per-AC rulebook here.

Report Source/diff `REVIEW_PASS` or `REVIEW_FAIL` separately from AC acceptance readiness. A blocking AC without adequate positive proof remains `NOT_VERIFIED` and `ACCEPTANCE_NOT_READY`, even if CI passes. CI PASS or REVIEW_PASS alone is not global acceptance. A changed H invalidates old final-head findings; obtain current exact-H CI and a new independent full-diff review. No implicit Reviewer Issue/PR metadata rights: publish a receipt only with a separate exact metadata grant and required Connector. Root may read it back but cannot impersonate or promote the Reviewer.
<!-- END:executor-guide:L2:review -->
