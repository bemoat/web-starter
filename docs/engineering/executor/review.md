<!-- BEGIN:executor-guide:L2:review -->
## Review

Read before either explicitly authorized candidate review or the required independent final-HEAD review. A Reviewer is a distinct native Child, never the Writer. Review permission, metadata effects, exact base/head, and the allowed mode come from the live Founder-approved Work Order. The review procedure does not grant Source, Git, PR, merge, or Issue-comment permission.

Before review-triggered Git probes, read the [Git Delivery Skill](../../../.agents/skills/git-delivery/SKILL.md) for its serialized read-only probe and Host-aware no-mutation requirements.

### Optional committed-candidate route

This route is only for a future task whose exact Work Order selects `CODEX_PRE_PR_CANDIDATE` and whose Host supports the full proof. It is not selected by documentation, a green CI check, or this restructuring's PR-first Work Order. The Writer commits candidate H0; the distinct Reviewer must verify complete locally committed B0/G0/H0 diff visibility, relevant oracle/fixture/Host inputs, actual Host permissions, Reviewer identity, and before/after no-Source/test/generated/Git/database/data/PR-mutation evidence. Git probes are serialized, use `GIT_OPTIONAL_LOCKS=0`, and are reviewed under actual Host permissions; `workspace-write` is not enforced read-only.

The candidate verdict is bound to the exact current committed Hn and full effective diff. Findings yield `PRE_PR_REVIEW_FAIL`; only the same Writer may make safe in-scope corrections, commit a new Hn, and obtain renewed candidate review. No fixed retry count or hidden approval. Missing visibility, distinct identity, or no-mutation proof yields `NOT_VERIFIED`/HOLD. Do not publish until the selected Work Order's required candidate verdict passes. Candidate PASS is never final PR-head `REVIEW_PASS`.

### Independent immutable final-HEAD route

After PR creation and exact-H CI readback, independently inspect the actual immutable final PR HEAD and complete effective diff. Where candidate evidence is reused, independently verify its equivalence to the final PR HEAD across paths, blobs, modes, adopted AC baseline, and material oracle/fixture/Host inputs. Record Writer and Reviewer Child identities, actual Host and permissions, exact base/head SHAs, findings, verdict, and before/after evidence showing no Source, test, generated-output, Git, database, data, or PR mutation. For `workspace-write`, record `HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED` unless actual enforcement is evidenced. Read the canonical [Reviewer acceptance contract](../reviewer-acceptance.md) only at this final-HEAD trigger; its frozen adopted AC oracles, classifications, evidence, refusal, and receipt rules remain the sole per-AC authority. Do not add a second per-AC rulebook here.

Report Source/diff `REVIEW_PASS` or `REVIEW_FAIL` separately from AC acceptance readiness. A blocking AC without adequate positive proof remains `NOT_VERIFIED` and `ACCEPTANCE_NOT_READY`, even if CI passes. CI PASS or REVIEW_PASS alone is not global acceptance. A changed H invalidates old final-head findings; obtain current exact-H CI and a new independent full-diff review. No implicit Reviewer Issue/PR metadata rights: publish a receipt only with a separate exact metadata grant and required Connector. Root may read it back but cannot impersonate or promote the Reviewer.
<!-- END:executor-guide:L2:review -->
