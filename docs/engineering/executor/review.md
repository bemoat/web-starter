<!-- BEGIN:executor-guide:L2:review -->
## Review

Read before either explicitly authorized candidate review or the required independent final-HEAD review. A Reviewer is a distinct native Child, never the Writer. Review permission, metadata effects, exact base/head, and the allowed mode come from the live Founder-approved Work Order. The review procedure does not grant Source, Git, PR, merge, or Issue-comment permission.

Before review-triggered Git probes, read the [Git Delivery Skill](../../../.agents/skills/git-delivery/SKILL.md) for its serialized read-only probe and Host-aware no-mutation requirements.

### Optional committed-candidate route

This route is only for a task whose exact Founder-approved Work Order selects `PRE_PUBLISH_CANDIDATE_PILOT` or, after explicit activation, `MANDATORY_PRE_PUBLISH` and whose Host supports the full proof. It is not selected by documentation, a green CI check, or this restructuring's PR-first Work Order. The Writer commits candidate Hn; a genuinely distinct Reviewer inspects the complete committed Hn diff against Bn/Gn, relevant oracle/fixture/Host inputs, actual Host permissions, Reviewer identity, and before/after no-Source/test/generated/Git/database/data/PR-mutation evidence. Git probes are serialized, use `GIT_OPTIONAL_LOCKS=0`, and are reviewed under actual Host permissions; `workspace-write` is not enforced read-only.

The candidate verdict is bound to exact Hn, tree, Bn/Gn, changed-path/mode/blob fingerprint, relevant material inputs and Host. Findings yield `PRE_PR_REVIEW_FAIL`; only the same Writer may make safe in-scope corrections, commit a new Hn, and obtain renewed candidate review. No fixed retry count or hidden approval. Missing visibility, distinct identity, or no-mutation proof yields `NOT_VERIFIED`/HOLD. Do not publish until the selected Work Order's required candidate verdict passes. Candidate PASS is never final PR-head `REVIEW_PASS`.

The Reviewer returns a bounded in-session report to Root; no Reviewer-authored Issue comment is required. Root independently reads the report and native Child identities/Host state, reconciles before/after no-mutation evidence, and establishes `ROOT_PROVENANCE_VERIFIED`. Root sends a single-use proof payload to the admitted Writer through the native session. The Writer supplies that secret-free structured payload on stdin to the existing Guard; do not store it in a file, pass an arbitrary environment `PASS` flag, or publish it to GitHub. The Guard verifies schema, IDs and current Git facts only; its provenance string cannot authenticate Reviewer identity. Root must refuse fabricated/self-declared evidence before dispatch.

For an exact `PR_FIRST_FINAL_HEAD` task, record positive task-mode authority through the same bounded Root-to-Writer transport. The legacy verdict is explicitly task-authorized and does not claim candidate review. Neither branch kind nor Source scope selects legacy mode by itself.

### Independent immutable final-HEAD route

After PR creation and exact-H CI readback, independently inspect the actual immutable final PR HEAD and complete effective diff. Where candidate evidence is reused, independently verify its equivalence to the final PR HEAD across paths, blobs, modes, adopted AC baseline, and material oracle/fixture/Host inputs. Record Writer and Reviewer Child identities, actual Host and permissions, exact base/head SHAs, findings, verdict, and before/after evidence showing no Source, test, generated-output, Git, database, data, or PR mutation. For `workspace-write`, record `HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED` unless actual enforcement is evidenced. Read the canonical [Reviewer acceptance contract](../reviewer-acceptance.md) only at this final-HEAD trigger; its frozen adopted AC oracles, classifications, evidence, refusal, and receipt rules remain the sole per-AC authority. Do not add a second per-AC rulebook here.

Report Source/diff `REVIEW_PASS` or `REVIEW_FAIL` separately from AC acceptance readiness. A blocking AC without adequate positive proof remains `NOT_VERIFIED` and `ACCEPTANCE_NOT_READY`, even if CI passes. CI PASS or REVIEW_PASS alone is not global acceptance. A changed H invalidates old final-head findings; obtain current exact-H CI and a new independent full-diff review. No implicit Reviewer Issue/PR metadata rights: publish a receipt only with a separate exact metadata grant and required Connector. Root may read it back but cannot impersonate or promote the Reviewer.
<!-- END:executor-guide:L2:review -->
