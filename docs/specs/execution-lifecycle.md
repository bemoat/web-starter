# Execution Lifecycle Contract — V1.4

Status: One canonical NORMAL `SOURCE` lifecycle under `MANDATORY_PRE_PUBLISH`. The recorded Founder activation boundary determines which Work Orders are new. The [ADR](../adr/execution-lifecycle-adr.md) records decision history; the owning Issue records exact authority. This Spec grants no Source, Git, Host, Reviewer metadata, PR, checkout or protected-merge rights. `NATIVE_BEHAVIOR=NOT_VERIFIED` until actual Native evidence exists.

## Ownership, precedence and progressive disclosure

- The live Issue, exact Founder-approved Work Order and verified current decision own scope, effects, AC baseline and timing. Root `AGENTS.md` owns global safety.
- This Spec owns lifecycle states, immutable identities, invariants and failure semantics. The ADR owns rationale. Executor L1 owns admission and progressive disclosure. Triggered Executor Review and Delivery L2 own procedures; the Git Delivery Skill owns Git Flow, Guard and proof transport HOW.
- The canonical [Reviewer acceptance contract](../engineering/reviewer-acceptance.md) owns per-AC proof, refusal and separately authorized Reviewer receipts. Load it only at its independent final-head review trigger.
- Read only task-triggered guidance. These states are logical transitions, not an engine, hook, router, daemon, CI job or duplicate evidence registry.

## Authority and compatibility boundary

Newly approved NORMAL Source Work Orders must explicitly select `MANDATORY_PRE_PUBLISH`. Dispatcher prepares the selection and Root verifies exact task authority, `SOURCE` scope and the recorded activation boundary. Missing or conflicting selection means HOLD/STOP. Branch name, receipt text, local configuration, Issue header or same-account authorship cannot select a workflow. PR-first and Pilot are not options for new Source tasks; unavailable capability does not permit fallback.

Work Orders explicitly approved before activation retain only their already-authorized requirements. Historical PR-first work does not need a candidate verdict retroactively. Historical candidate approvals retain their required proof. Existing PRs, consumed grants, historical STOPs and acceptance evidence are neither migrated nor upgraded. This compatibility is not a second canonical lifecycle for new work.

The existing Guard retains three protocol enum values for compatibility. Protocol support does not authorize selecting them for a new Source task; the Git Delivery Skill documents transport. No Guard implementation or proof-schema change is implied. A Source release/hotfix cannot be relabeled `NON_SOURCE` to bypass this policy. Non-Source operations require their own exact authority.

## Canonical states and transitions

### 1. Admitted

Admission requires current exact authority, scope, allowed effects, exclusive ownership, Host capability, canonical checkout, WIP preservation, protected refs, PStack provenance and required evidence. Root remains controller-only. One exclusive native Writer owns Source changes in one physical checkout. The first Source edit follows positive Stage B, guarded feature start, verified expected ref/base/HEAD and Root `SOURCE_MUTATION_ALLOWED`. A prior grant, design or completed checklist cannot admit a task.

### 2. Implementing and testing

The Writer implements only approved behavior and runs only authorized checks with verified effects and fixtures. TDD is used when selected or required by the Work Order:

- RED writes and runs a failing test demonstrating the intended behavior.
- GREEN implements the minimum behavior that passes that test.
- REFACTOR improves structure without changing required behavior and reruns required tests.

An expected RED result is evidence for the TDD cycle, not a delivery failure. A test that fails for an unrelated setup error does not establish RED. Regardless of development method, all required authorized local tests must pass before candidate review. Failed, skipped or unobserved required checks cannot be reported as PASS.

### 3. Committed candidate and independent check

After required tests pass, the Writer commits immutable Hn under the authorized Git workflow. A genuinely distinct native Reviewer inspects the complete Hn diff against Bn/Gn, relevant tests/oracles, fixture and Host inputs, actual permissions and before/after no-mutation evidence.

Candidate evidence binds Hn, its tree, Bn/Gn, changed paths/modes/blobs, material inputs and Reviewer identity. `PRE_PR_REVIEW_FAIL` returns to the same Writer for bounded in-scope correction, required retesting, a new immutable candidate and fresh independent review. No fixed retries or extra approval are inferred. Missing visibility, identity or evidence remains `NOT_VERIFIED` and blocks delivery.

### 4. Verified candidate and guarded delivery

Only `PRE_PR_REVIEW_PASS` on the exact candidate permits Root to verify provenance, distinct Writer/Reviewer identities and complete evidence. The existing matching Guard must then pass before first Publish or each later Push. A failing, missing, stale or unobservable required predicate means STOP before the Git effect, with no PR-first fallback. Every changed Hn requires retesting and fresh independent candidate review.

First publish establishes the remote topic ref before PR creation. A later push updates that ref and the existing PR. Read back remote/upstream, PR identity, base and immutable head after each effect. Git Flow publish must not be repeated on an already-published branch.

### 5. Exact-head CI, final review and current-base integration

Automatic App15368 `check=PASS` must match the exact immutable PR head. An independent native final-head Reviewer inspects the complete effective PR diff. Candidate PASS never substitutes for final-head `REVIEW_PASS`. Any reused candidate evidence requires independently verified identity/equivalence across B/G/H, full diff and material inputs.

Positive `INTEGRATION_CURRENT_PASS` must cover live protected base Bcur/Gcur. Exact-H green CI alone is insufficient under non-strict required-check freshness. Base drift withdraws readiness until review equivalence or fresh independent review, and positive current-base integration, are established. Changed H invalidates old-H CI, review, receipts and current-base proof.

### 6. Ready for Founder merge

Root reconciles current H, live base, full effective diff, exact-head CI, independent final-head review, current-base integration and every adopted premerge blocker. Only the Founder decides and performs protected merge. CI PASS or Source/diff review PASS alone is neither merge readiness nor Issue acceptance.

## Fail-closed invariants

- `CORRECT` permits only the next safe in-scope Writer action. `HOLD` waits for missing evidence or external action without prohibited effects. `STOP` marks an unsafe authority, ownership, Host, budget or no-safe-path boundary.
- Required tests cannot be failing at candidate review or Git Delivery. Candidate review cannot be missing, failing or stale before Publish/Push. Wrong oracle or missing negative evidence cannot produce AC PASS.
- Reviewer permission does not grant Source, test, generated-output, Git, database, data, PR or Issue mutation. Root cannot impersonate a Reviewer. Actual Host permissions and before/after no-mutation evidence remain required; workspace-write is not enforced read-only.
- Preserve tracked, untracked, ignored, generated and editor-visible WIP, secrets, the original D1 database and its WAL/SHM. No unapproved remote Cloudflare, migration, deployment or production access.
- No static document, deterministic test or CI result proves Native behavior. Keep unobserved Native evidence `NOT_VERIFIED`. A Native Pilot requires separate task authority if undertaken and is not an activation prerequisite.

## Separate maintenance and acceptance boundaries

`HARNESS_RECOVERY` retains its exact separate admission and safety semantics. It is not an alternative NORMAL Source workflow.

Postmerge Maintenance is separate from Source delivery. After Founder merge, verify actual merge SHA M and App15368 `check=PASS` on M. Checkout release requires its own unused objective-specific one-shot, prior Writer release, new exclusive Maintenance ownership and fresh Host/ref/lock/WIP/ancestry checks. A safe no-op and FF-only release are both governed by that grant. Terminal PASS/STOP consumes it. See the triggered [Checkout release procedure](../engineering/executor/checkout-release.md).

Keep each proof linked to its adopted AC, observable oracle, immutable H or M, fixture/Host identity, independent verdict and remaining owner/trigger. Distinguish delivery, merge readiness and Issue acceptance. Missing evidence is `NOT_VERIFIED`; only genuinely preauthorized and evidenced `NOT_APPLICABLE` is allowed. Do not create a trace database, extra approval layer or false backfill.
