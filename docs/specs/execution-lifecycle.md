# Execution Lifecycle Contract — V1.5

Status: The protected NORMAL `SOURCE` lifecycle under `MANDATORY_PRE_PUBLISH` governs delivery of the PStack-first cutover. After the recorded Founder activation boundary, the routine route below governs newly approved routine work. The [ADR](../adr/execution-lifecycle-adr.md) records decision history; the owning Issue records exact authority. This Spec grants no Source, Git, Host, Reviewer metadata, PR, checkout or protected-merge rights. `NATIVE_BEHAVIOR=NOT_VERIFIED` until actual Native evidence exists.

## Ownership, precedence and progressive disclosure

- The applicable Founder approval and existing task record own scope and effects. Exact Work Orders retain their recorded acceptance and timing requirements where they still govern. The [Shared Safety Kernel](../engineering/executor-guide.md#shared-safety-kernel) owns common safety.
- This Spec owns lifecycle states, immutable identities, invariants and failure semantics. The ADR owns rationale. Executor L1 owns admission and progressive disclosure. Triggered Executor Review and Delivery L2 own procedures; the Git Delivery Skill owns Git Flow, Guard and proof transport HOW.
- The canonical [Reviewer acceptance contract](../engineering/reviewer-acceptance.md) owns per-AC proof, refusal and separately authorized Reviewer receipts. Load it only at its independent final-head review trigger.
- Read only task-triggered guidance. These states are logical transitions, not an engine, hook, router, daemon, CI job or duplicate evidence registry.

## PStack-first routine delivery

### Activation

Use this route for new routine work only after the cutover PR has been Founder-merged into protected `dev`, its actual merge tree and required exact-merge CI have been verified, and activation is recorded in [the cutover Issue](https://github.com/bemoat/web-starter-v2/issues/106). Before recording activation, verify access to the immutable standard from a fresh Native Codex chat and verify the actual selected PStack package and enabled dependency closure against [the upstream release](https://github.com/michael-denyer/pstack-claude/tree/abedb40100a6fab56f991bfcd76834a4d9191418). Package labels alone do not establish provenance. Upstream hooks stay inactive. For cutover delivery use the pre-existing protected policy, exact Issue approval, and unchanged protected tools.

After activation, this section takes precedence for newly approved routine work. Existing Work Orders and their history remain bound to the policy and authorization under which they were approved. Keep exact protected Recovery, separately authorized checkout-only maintenance, and Founder-personal governance routes for their applicable effects. Routine work cannot activate those routes or use a candidate policy to authorize its own delivery.

### Authority and execution

One explicit Founder approval of the objective and scope authorizes ordinary in-scope engineering, tests, corrections, and permitted PR automation until completion, cancellation, or material scope change. Keep the approval and its scope attributable in the existing task record. Use PStack and Native Codex for execution, handoff, and resumption. Routine work needs no separate versioned Work Order, approval or consumption record per operation, active-minute ledger, clock deadline, or correction quota. Seek fresh approval for changed scope or materially different effects.

Apply [shared safety](../engineering/executor-guide.md#shared-safety-kernel) and the pinned standards in [the repository entrypoint](../../AGENTS.md). Verify actual Host permission and executable provenance, canonical repository and effective origin, and the current worktree, branch, HEAD, WIP, locks, and previous operation before consequential effects. Give each writable worktree one accountable writer and serialize shared Git effects. Preserve unrelated WIP and reconcile custody on handoff. Before checks, verify fixtures, environment loaders, commands, generated outputs and local data isolation using the [implementation safety rules](../engineering/executor/implementation.md#q0-before-tests). Apply the [Good Test Authoring Contract](../engineering/executor/implementation.md#good-test-authoring-contract) when tests change.

### Review and delivery

Obtain independent prepublication review of the exact tested candidate. Keep independent final-head review at the complete immutable PR head, [required CI from the trusted issuer](#required-ci-evidence), and positive current-base integration evidence. Refresh affected evidence on changed head, base, or inputs. Use authorized native topic publication, draft PR creation, and Babysit where the Host and repository allow them. Keep the protected Git controls for routes that require them. The Founder alone merges protected branches. Where Agent write controls cannot exclude protected merge, the Founder retains the affected write. Verify the actual merger, merge revision, reviewed content, and required checks on that revision. Shipping and Autopilot are outside the initial pilot.

### Resume and stop

On pickup, reconcile the task, worktree, branch, HEAD, custody and last consequential operation. Use native session context and the existing task record. Verify actual results before repeating an operation that may have taken effect. Stop the affected operation when authority, safety, or its result is uncertain. Escalate genuine safety concerns, stalled progress, and material scope changes. Completion, cancellation and material scope change end the original routine authorization.

## Authority and compatibility boundary

Read the [Shared Safety Kernel](../engineering/executor-guide.md#shared-safety-kernel) before governed effects, including authorized Native-first Issue metadata operations before Source approval or admission.

Newly approved NORMAL Source Work Orders must explicitly select `MANDATORY_PRE_PUBLISH`. The authorized Dispatcher, or Native Root for an expressly adopting Native-first Work Order, prepares the selection; Root verifies exact task authority, `SOURCE` scope and the recorded activation boundary. Missing or conflicting selection means HOLD/STOP. Branch name, receipt text, local configuration, Issue header or same-account authorship cannot select a workflow. PR-first and Pilot are not options for new Source tasks; unavailable capability does not permit fallback.

Work Orders explicitly approved before activation retain only their already-authorized requirements. Historical PR-first work does not need a candidate verdict retroactively. Historical candidate approvals retain their required proof. Existing PRs, consumed grants, historical STOPs and acceptance evidence are neither migrated nor upgraded. This compatibility is not a second canonical lifecycle for new work.

The existing Guard retains three protocol enum values for compatibility. Protocol support does not authorize selecting them for a new Source task; the Git Delivery Skill documents transport. No Guard implementation or proof-schema change is implied. A Source release/hotfix cannot be relabeled `NON_SOURCE` to bypass this policy. Non-Source operations require their own exact authority.

### Native-first NORMAL delivery

Each consumer requires its own verified prospective Native-first activation record. Native-first is the prospective default for new NORMAL Source objectives after that boundary. The existing controller-only Native Root may clarify the objective through context-first Grill/Plan using task-relevant protected repository and Issue reads, prepare the exact versioned Work Order, receive the Founder's explicit decision directly, and record the delegated attestation in the owning Issue. Do not require a separate ChatGPT Dispatcher or a mandatory planning ceremony.

Before Source approval, Root may create or manage only the objective's GitHub Issue metadata (including the proposal and decision record) through an existing authorized Connector when the Founder expressly authorizes those metadata effects. This separate permission grants no Child admission, Source, test, local Git, ref, PR, CI, database, deployment, or merge authority. Read back Issue changes; reconcile existing objectives and avoid duplicates. GitHub Issues are the durable authority record, not an authority grant by themselves.

For each new NORMAL SOURCE Work Order explicitly adopting this Native-first route, the Founder must approve the exact version and scope directly. Root records and reads back the attributable direct Founder decision, exact Work Order reference/version, permitted scope/effects, exclusions, validity, finite bounds and any amendments or supersession in the owning Issue. Root must not self-approve, infer approval from a GitHub account or generic text, or treat its proposal or attestation alone as Founder authority. Apply the same provenance and fail-closed standard as Dispatcher attestation; no cryptographic human-authorship or runtime identity claim without evidence.

For these expressly adopting Work Orders only, this subsection supersedes exclusive Dispatcher preparation and attestation assignments in this entrypoint and referenced guidance. References to Dispatcher preparation, recorded Dispatcher attestation and the associated handoff are satisfied by the equivalent authorized Native Root preparation, direct Founder decision attestation and reconciliation; no other gate, actor requirement or effect authorization is superseded. Root remains controller-only: coordinate admission, the one exclusive Writer, distinct independent Reviewer, bounded corrections, Git/PR delivery and CI under the existing procedures; never perform Writer effects or merge. Retain single-session NORMAL delivery and lawful bounded continuation without duplicate approvals for unchanged authorized effects.

Verify the actual Native Connector availability, authorized Issue read/write, durable readback and direct Founder-decision attestation on genuine work; do not infer capability from a tool name, prior receipt, static text or CI. If unavailable or unprovable, block the affected operation and use the existing Dispatcher-mediated route only with valid applicable Founder authority, no silent grant migration or uncertain-effect replay. The ChatGPT Dispatcher is no longer a mandatory routine participant after lawful activation; retain it for legacy/non-adopting Work Orders and capability fallback. ChatGPT Architect remains available for on-demand consultation. Existing HARNESS_RECOVERY, postmerge checkout-release, independent review, exact-head and exact-merge CI, current-base integration, Founder-only merge, historical debt and consumed-grant requirements remain unchanged.


### Maintenance profile

The existing `harness-maintenance` profile is an eligible capability only after the Founder-selected profile and the active Host permissions are independently observed; its name or configuration grants no task or Git authority. NORMAL use must have a fresh Founder-approved NORMAL `SOURCE` Work Order selecting `MANDATORY_PRE_PUBLISH`, with the exact editable and staging manifest, Writer, independent Reviewer, permitted effects, and finite correction budget recorded. Root remains controller-only, and the normal admission, PStack, lifecycle, Guard, GitHub, and Founder-only merge requirements still apply. `HARNESS_RECOVERY` follows its separate approved route and does not convert into NORMAL maintenance.


For maintenance-profile work, each permitted candidate correction stays with the original Writer and within the Work Order's finite budget. Every changed candidate requires fresh applicable checks and independent review. Before a local stage or candidate commit, verify and record the exact authorized path set, Writer identity and provenance, task authority, Host, custody, WIP, locks, and pending-effect state; read back the staged diff and resulting candidate against that manifest. A profile, candidate, receipt, proof field, or non-denial result cannot authorize another operation or bypass the protected Guard.


### Delivery readback

Read GitHub back after each authorized Issue, PR, ref, CI, or review change. Apply [required CI evidence](#required-ci-evidence), independent final-head review under the operative policy, positive current-base integration, and Founder-only protected merge. Follow any approved conditional checkout-release clause only after verified Founder merge.

### Required CI evidence

Reconcile the exact Work Order's repository, protected ref, required check names and trusted issuer identities with the effective live branch protection. Require a known successful result for every effective required check from its matching trusted issuer on the exact immutable PR head and, where applicable, on the actual merge SHA. Bind the evidence to the correct repository, PR and ref; a same-name result from another issuer does not qualify. Missing, ambiguous, conflicting, stale, wrong-head or wrong-merge evidence and protection drift block the affected transition until reconciled. CI success does not grant authority to publish, merge, retry or rerun CI.

## Founder constitutional governance amendments

Apply the [Shared Safety Kernel](../engineering/executor-guide.md#shared-safety-kernel) before Founder-personal observations or effects.

NORMAL and HARNESS_RECOVERY govern Agent execution.
They do not constitute the repository Founder's
constitutional authority to amend the governance
that defines those execution contracts.

When governance itself prevents its safe amendment,
the Founder may personally deliver an exact,
explicitly approved documentation-only governance
amendment through an existing permitted human
operator route and a protected pull request.

Record the governance conflict, exact amendment,
baseline, editable manifest, operator, permitted
effects and finite bounds in the owning Issue.

This is not an execution mode, emergency Recovery
eligibility, an Agent fallback or delegated authority.
It does not require Agent admission, Native stdin,
Agent Runner execution or Guard proof.

The Recovery operator-specific delivery requirements
continue to govern Recovery Work Orders, not this
Founder-personal governance amendment.

No Agent may perform, authorize or indirectly
reroute mutation through this provision.
Actual Host restrictions remain binding.

Preserve exclusive mutation custody, existing WIP,
locks, protected data, repository and ref identity,
reviewed-content identity and non-force delivery.

Require independent review of the exact amendment
before publication, independent final-head review,
exact-head required CI and current-base integration
before Founder-only protected PR merge.

Verify the exact merge SHA and required CI before
any prospective activation.

An unknown dispatch must be reconciled without
replay. Missing applicable safety evidence blocks
the affected effect.

No historical grant, STOP, delivery deviation,
acceptance debt or checkout-release authority is
altered by this provision.


## Harness Recovery

Apply the [Shared Safety Kernel](../engineering/executor-guide.md#shared-safety-kernel) before Recovery observations or effects.

Default execution mode is NORMAL.

HARNESS_RECOVERY applies only to a fresh, exact Founder-approved Work Order recorded in the owning Issue. It must explicitly select HARNESS_RECOVERY and identify the repair target, allowed paths/effects, fixture boundaries, one exclusive Maintenance Writer, a distinct independent Reviewer, bounded attempts, and delivery ownership. An existing NORMAL Work Order does not migrate into Recovery. Agents cannot self-activate Recovery or reuse consumed authority.

For that Recovery Work Order only, this entry supersedes the NORMAL Root/Child orchestration, PStack Stage A/B, NORMAL task-specific AC admission procedure, and NORMAL guarded feature-start/SOURCE_MUTATION_ALLOWED sequence. NORMAL L1 must not be reapplied as Recovery admission. This exception does not waive the Safety kernel, Host/ownership/WIP/lock checks, data isolation, independent review, or protected-branch requirements.

For exact future Recovery Work Orders expressly adopting the lawfully activated MVSH decision, use the [adopting Recovery contract](#minimum-viable-safe-harness-adopting-recovery-objectives) for operator assignment, effect-specific admission, sequential custody, HOLD/WAIT/CORRECT/terminal dispositions, evidence reuse and reviewed patch identity. Use the Git Delivery Skill for observations and delivery. The non-adopting Recovery procedures and requirements in this section remain operative for their applicable Work Orders; no existing grant migrates. The common safety, independent review, isolated-fixture, raw-Git and protected delivery requirements below apply to both routes except for the expressly scoped operator and disposition differences.

For non-adopting Recovery, retain the existing flow: evidence-based triage -> lightweight admission -> guarded start or exact reuse -> scoped fix and focused regression -> independent patch review -> guarded stage/commit -> guarded publish/push and PR -> exact-head CI -> independent final-head review and current-base integration -> Founder merge. For expressly adopting Recovery, use the same required outcomes and the Spec's operator-specific sequence; authorized start or exact reuse, Source admission and verified custody precede repair.

The Reviewer must be distinct from the Maintenance Writer, inspect the full affected diff and relevant positive/negative regression oracles, and record actual identity, Host permissions, findings, and before/after no-mutation evidence. The Reviewer must not mutate Source, tests, generated output, Git, fixtures, databases, data, or PR state; Issue/PR metadata writes require separate authority. Unobservable required evidence remains NOT_VERIFIED, never PASS.

Formal RCA is required only when a root cause is supported by evidence. Unverified causes remain hypotheses. Bounded in-scope fix/retest iterations are permitted only as explicitly approved.

Preserve Founder authority, repository identity, actual Host permissions, exclusive checkout ownership, all WIP, Git lock safety, secrets/D1/Cloudflare isolation, and required GitHub protection. Block the affected effect when a required predicate is unsatisfied. Apply the [Shared Safety Kernel](../engineering/executor-guide.md#shared-safety-kernel) disposition rule. Historical STOPs and consumed Work Orders remain consumed; only a fresh exact Founder grant permits another attempt.

The Maintenance Writer may edit only approved paths and perform only the recorded effects. Agent-operated Recovery Git effects require the fixed-operation Runner and matching protected Guard in the Git Delivery Skill. Root independently reconciles authority and review evidence, and the invoking Writer independently checks those bindings; the process route and deterministic checks do not authenticate actors or establish atomic grant consumption. For an adopting repair-only Writer or Reviewer, apply only the observation and effect predicates relevant to that actor's actual operations; use the Spec and Skill for verified state evidence reuse. Explicitly authorized disposable local test fixtures may perform isolated Git initialization, commits, switches, and local-remote effects solely for regression testing. They must not use canonical Git metadata, production credentials, or real remotes. Use the Git Delivery Skill's bounded probe for supported local admission observations. The prospective ordinary raw-read policy removes a flag-only hard gate for `GIT_OPTIONAL_LOCKS=0`; this does not make raw Git reads side-effect-free. Until this policy is operative on the consumer’s protected ref, agents continue to set the flag on every raw checkout Git process. The protected opening probe and Guard continue to require it.

For non-adopting Recovery, ordinary delivery is Agent-driven only when the exact Work Order and actual Host permit it. If the normal Guard or Native provenance route is broken or demonstrably unavailable, the Founder may personally use a separately authorized bounded manual delivery path; no Agent may execute or authorize that exception. For expressly adopting Recovery after lawful activation, the exact Work Order may instead preselect the lawful Founder-personal route under the Git Delivery Skill and lifecycle Spec; this creates no exception for an Agent and cannot authorize delivery of its own candidate policy. Before every canonical Git effect verify repository/origin/push destination, exact branch/base/HEAD, one worktree, ownership, WIP, locks, expected effects, and non-force behavior. Apply the applicable executable, configuration and effect predicates in the Skill. Record dispatch before release and never replay an unknown or consumed attempt. Block any effect whose safety predicates fail; use the applicable disposition contract, never bypass a failed predicate. Never report Guard PASS without an actual Guard PASS. Agent self-edit requires an immutable pre-edit protected Guard and Runner with verified import closure; a candidate cannot authorize its own delivery.

Required PR evidence includes [required CI evidence](#required-ci-evidence), an independent full-diff final-head review with no-mutation evidence, and positive current-base integration proof. Any changed HEAD invalidates dependent review/CI evidence. Base drift withdraws readiness until integration and review equivalence are verified. Founder alone merges protected branches. Verify the actual merge SHA and its required checks before any separately authorized postmerge checkout release. Never claim Native behavioral PASS from deterministic tests, CI, or self-report alone.

All other tasks follow the NORMAL route in the [repository entrypoint](../../AGENTS.md).



## Canonical states and transitions

### 1. Admitted

Admission requires current exact authority, scope, allowed effects, exclusive ownership, Host capability, canonical checkout, WIP preservation, protected refs, PStack provenance and required evidence. Orchestrator remains controller-only. One exclusive native Implementation Agent owns Source changes in one physical checkout. The first Source edit follows positive Stage B, guarded feature start, verified expected ref/base/HEAD and Orchestrator `SOURCE_MUTATION_ALLOWED`. If an exact Work Order expressly adopts an existing topic, attributable original guarded-start provenance replaces a new start; fresh Stage B, current ref/base/HEAD verification and Orchestrator's Source gate still apply, and start is never replayed. A prior grant, design or completed checklist cannot admit a task.

### 2. Implementing and testing

The Implementation Agent implements only approved behavior and runs only authorized checks with verified effects and fixtures. TDD is used when selected or required by the Work Order:

- RED writes and runs a failing test demonstrating the intended behavior.
- GREEN implements the minimum behavior that passes that test.
- REFACTOR improves structure without changing required behavior and reruns required tests.

An expected RED result is evidence for the TDD cycle, not a delivery failure. A test that fails for an unrelated setup error does not establish RED. Regardless of development method, all required authorized local tests must pass before candidate review. Failed, skipped or unobserved required checks cannot be reported as PASS.

### 3. Committed candidate and independent check

After required tests pass, the Implementation Agent commits immutable Hn under the authorized Git workflow. A genuinely distinct native Independent Reviewer inspects the complete Hn diff against Bn/Gn, relevant tests/oracles, fixture and Host inputs, actual permissions and before/after no-mutation evidence.

Candidate evidence binds Hn, its tree, Bn/Gn, changed paths/modes/blobs, material inputs and Independent Reviewer identity. `PRE_PR_REVIEW_FAIL` returns to the same Implementation Agent for bounded in-scope correction, required retesting, a new immutable candidate and fresh independent review. No fixed retries or extra approval are inferred. Missing visibility, identity or evidence remains `NOT_VERIFIED` and blocks delivery.

### 4. Verified candidate and guarded delivery

Only `PRE_PR_REVIEW_PASS` on the exact candidate permits Orchestrator to verify provenance, distinct Implementation Agent/Independent Reviewer identities and complete evidence. The existing matching Guard must then pass before first Publish or each later Push. A failing, missing, stale or unobservable required predicate means STOP before the Git effect, with no PR-first fallback. Every changed Hn requires retesting and fresh independent candidate review.

First publish establishes the remote topic ref before PR creation. A later push updates that ref and the existing PR. Read back remote/upstream, PR identity, base and immutable head after each effect. Git Flow publish must not be repeated on an already-published branch.

### 5. Exact-head CI, final review and current-base integration

[Required CI evidence](#required-ci-evidence) must match the exact immutable PR head. A native final-head Independent Reviewer inspects the complete effective PR diff. Candidate PASS never substitutes for final-head `REVIEW_PASS`. Any reused candidate evidence requires independently verified identity/equivalence across B/G/H, full diff and material inputs.

Positive `INTEGRATION_CURRENT_PASS` must cover live protected base Bcur/Gcur. Exact-H green CI alone is insufficient under non-strict required-check freshness. Base drift withdraws readiness until review equivalence or fresh independent review, and positive current-base integration, are established. Changed H invalidates old-H CI, review, receipts and current-base proof.

### 6. Ready for Founder merge

Orchestrator reconciles current H, live base, full effective diff, exact-head CI, independent final-head review, current-base integration and every adopted premerge blocker. Only the Founder decides and performs protected merge. CI PASS or Source/diff review PASS alone is neither merge readiness nor Issue acceptance.

## Fail-closed invariants

- For NORMAL and non-adopting tasks, `CORRECT` permits only the next safe in-scope Implementation Agent action. Recoverable `HOLD` requires exact Work Order permission, valid authority and remaining budget, attributable proof of no Guard/Git dispatch and no pending actor/effect, and unchanged safe Host, custody, candidate H/tree, refs, WIP and locks. `STOP` is terminal for wrong or unprovable authority, exhausted budget, unsafe or changed state, or uncertain dispatch. For expressly adopting Recovery, block the affected effect and classify the disposition under the adopting Recovery contract below; retain the existing dispatch/consumption rules and separate one-shot restrictions.
- Required tests cannot be failing at the applicable review or Git Delivery boundary. For the applicable committed-candidate route, candidate review cannot be missing, failing or stale before Publish/Push. For expressly adopting Recovery, use the reviewed frozen-patch and resulting commit identity requirements below. Wrong oracle or missing negative evidence cannot produce AC PASS.
- Independent Reviewer permission does not grant Source, test, generated-output, Git, database, data, PR or Issue mutation. Orchestrator cannot impersonate an Independent Reviewer. Actual Host permissions and before/after no-mutation evidence remain required; workspace-write is not enforced read-only.
- Apply the [Shared Safety Kernel](../engineering/executor-guide.md#shared-safety-kernel) to WIP, protected data and external effects; preserve editor-visible WIP.
- No static document, deterministic test or CI result proves Native behavior. Keep unobserved Native evidence `NOT_VERIFIED`. A Native Pilot requires separate task authority if undertaken and is not an activation prerequisite.

## Separate maintenance and acceptance boundaries

Non-adopting `HARNESS_RECOVERY` retains its exact separate admission and safety semantics. Recovery is not an alternative NORMAL Source workflow. Expressly adopting Recovery follows the contract below.

Postmerge Maintenance is checkout-only `NON_SOURCE`. After Founder merge, verify actual merge SHA M and [required CI evidence](#required-ci-evidence) on M. Checkout release requires its own unused objective-specific one-shot, a positive current-custody handoff, new exclusive Maintenance ownership, and fresh Host/ref/lock/WIP/ancestry checks. Source PStack Stage A/B, AC admission, Guard and candidate review remain on the Source route. The one-shot governs a verified no-op, safe switch, and bounded fetch/fast-forward when required. Terminal PASS/STOP consumes it. See the triggered [Checkout release procedure](../engineering/executor/checkout-release.md).

Keep each proof linked to its adopted AC, observable oracle, immutable H or M, fixture/Host identity, independent verdict and remaining owner/trigger. Distinguish delivery, merge readiness and Issue acceptance. Missing evidence is `NOT_VERIFIED`; only genuinely preauthorized and evidenced `NOT_APPLICABLE` is allowed. Do not create a trace database, extra approval layer or false backfill.

### Minimum Viable Safe Harness: adopting Recovery objectives

This contract applies prospectively only to exact Founder-approved HARNESS_RECOVERY Work Orders expressly adopting the lawfully activated MVSH decision. It governs only the specified Recovery differences. NORMAL, non-adopting Recovery Work Orders, historical Work Orders and separate postmerge maintenance retain their applicable pre-existing protected procedures, dispositions, exact approvals and consumption rules. Do not delete operative requirements on which those Work Orders depend, silently migrate an existing grant, or use a candidate to authorize its own delivery. Where a shared clause refers to a NORMAL or non-adopting operation, apply it only to that operation; the expressly adopting Recovery contract controls its authorized Recovery-specific application.

#### Authority and operator selection

One objective grant identifies the existing required authority bounds, including named operators, permitted effects, sequential handoff boundaries, validity and finite admission, correction and operation budgets.

Select the lawful, capable operator before the applicable effect. Source repair admission verifies exact authority, the admitted repair actor's actual permissions, positive current exclusive ownership, the authorized feature ref/base/HEAD and safe checkout state, approved paths and applicable Source/data safety. An authorized feature start or exact reuse and verified handoff must precede Source mutation. Before each authorized test, verify the applicable test, fixture, environment and output safety predicates. A repair-only Writer does not need to prove or exercise Agent Git delivery capability for effects assigned to another authorized operator. Use applicable checkout-state observations under the Git Delivery Skill; the receiving actor need not invoke Git solely to consume valid evidence. Missing required state evidence blocks the affected effect.

An operator change within the originally approved ownership rules requires verified handoff, not another objective approval. A change outside those rules requires a new exact Founder decision.

#### Single active mutator

Only one authorized operator may mutate the canonical checkout at a time.

Before transferring mutation ownership, positively establish the outgoing operator's release or attributable Founder-controlled quiescence, completed or resolved command accounting, and absence of pending effects. Verify the incoming operator's authority, actual permissions, current checkout, refs, WIP, locks and applicable tool identity.

A chat response, clean status, absent lock or elapsed time alone does not establish release. A competing owner or unresolved consequential dispatch blocks further mutation.

Independent Reviewers remain distinct and nonmutating.

#### Evidence binding and reuse

Reuse evidence only while its identity and material dependencies remain valid. Bind each relevant record to the Work Order version, actor, effect, target, observed state and evidence source.

Immutable evidence may be reused against the same verified identities. Session observations may be reused within their unchanged applicable window. Reverify volatile facts at the applicable effect boundary.

Actor changes invalidate actor-specific permission and capability evidence, not unrelated immutable evidence. Changed checkout, tool bytes, configuration, refs, WIP, locks, test inputs, patch or authority invalidate their dependent evidence. Current-window unexplained interference or uncertain effects remain terminal.

An observation made by another operator may supply corroborating state evidence; it cannot establish the receiving operator's own permissions, executable integrity or independent identity. The receiving operator verifies applicable bindings and current facts through lawful observations.

#### Pre-effect HOLD, WAIT and correction

Use the existing Work Order states and dispatch contract.

For adopting Recovery objectives, a recoverable pre-effect HOLD is a gate disposition within AUTHORIZED or RUNNING, not a new lifecycle state. It requires valid exact authority, explicit HOLD permission, remaining budget, a named safely correctable deficiency, positive proof that neither the applicable Guard/proof invocation nor consequential operation was dispatched, and no unresolved actor or effect.

HOLD permits only authorized safe evidence acquisition or setup correction. It grants no Source mutation before Source admission and no affected consequential operation before its gate passes.

Maintain WAITING_EVENT for named expected external dependencies after admission, under its existing transition rules. A planned Founder handoff may WAIT when its conditions are satisfied. Do not transition AUTHORIZED directly into WAITING_EVENT.

CORRECT permits the originally admitted Writer to make expressly authorized in-scope changes, rerun required checks and obtain fresh independent review within the existing finite budget.

Expected test or review failure is not itself terminal. Actual denial of a required operation, invalid or unprovable authority, unsafe state, unexplained current-window interference, unknown consequential completion or any governing terminal refusal remains STOP. Expiry or exhausted required budget ends authority under the existing terminal rules.

A planned sequential ownership transition is not unexplained drift; it requires the positive handoff and fresh applicable admission defined above.

Do not replay unknown or consumed effects, revive terminal grants or route around an actual Host denial. Retain the existing operation-specific dispatch, proof-consumption and retry requirements.

#### Recovery patch and delivery identity

Before Recovery stage/commit, the distinct independent Reviewer inspects the complete frozen patch against its exact parent, sorted changed-path/mode/raw-blob identity, approved manifest, required passing checks and material inputs. Include additions, deletions and mode changes.

Before stage/commit, verify that the approved reviewed identity remains current. Stage only the authorized manifest and verify the staged identity before commit. Read back the resulting commit parent, tree, complete changed paths, modes and blobs, preserved WIP and expected effects.

A mismatch blocks delivery. Reconcile the actual state; do not automatically repair or repeat a dispatched Git operation.

Publish or push only the exact authorized commit derived from the valid reviewed patch. A changed patch or material input requires fresh affected checks and independent review.

The independent final-head review, [required CI evidence](#required-ci-evidence), current-base integration, Founder-only merge and separate checkout-release authority remain mandatory.

#### Compatibility

The existing Event-driven execution contract supplies authority bounds, state transitions, dispatch accounting, retry and consumption semantics. This section defines only the Recovery-specific application.

The NORMAL committed-candidate route, PStack admission, non-adopting Recovery admission/delivery procedures, historical dispositions and separate checkout-release grants remain unchanged. For expressly adopting Recovery, the Spec's pre-effect HOLD and terminal rules govern classification after blocking an affected effect; no generic STOP wording, dispatcher shorthand or duplicate procedure can broaden or narrow that disposition. A required terminal refusal, actual denial or safety failure remains terminal. No rule here grants an effect or weakens existing observation, fixture, raw-Git, independent review, CI or protected-data requirements.

Unobserved Native behavior remains NOT_VERIFIED. Structural acceptance is not protected activation or operational acceptance.

## Event-driven execution V1

Status: `EVENT_DRIVEN_EXECUTION_V1` is Founder-accepted; rollout history and its boundary are recorded in the [ADR](../adr/execution-lifecycle-adr.md#event-driven-execution-v1-decision). `NATIVE_BEHAVIOR=NOT_VERIFIED` remains unchanged. This section does not activate a Host capability or override protected admission. It applies only when an exact Founder-approved Work Order adopts it. Existing tasks do not migrate automatically.

### Work Order authority and operation authority

Work Order authorization approves one objective within stated boundaries. Execution operations exercise that authority. Resume continues from a verified checkpoint. Operation-specific grants determine which effects may occur and which permissions are consumed. None of these is interchangeable. A GitHub event supplies evidence to inspect, never new authorization.

An adopted Work Order identifies the following bounds in its existing authority record:

| Bound | Required meaning |
| --- | --- |
| Identity and scope | Exact versioned Work Order and Founder decision, repository, Issue, objective, approved paths, canonical Source policy, PR and branch when established. |
| Ownership and environment | Controller, exclusive Writer, distinct Reviewer, one physical checkout, actual Host permissions, allowed fixtures and data boundaries. For expressly adopting Recovery, identify approved sequential operators and effect assignments under the adopting contract. Ownership must be positively verified at admission and consequential effects. |
| Permitted operations | Named effects, responsible actors, targets and preconditions. A conditional postmerge grant is explicit and separate. No operation is inferred from the objective alone. |
| Validity | Explicit expiry or objective/PR completion boundary, cancellation, supersession and other terminal conditions. Any required postmerge outcome must fit within its explicit grant validity. Merge and waiting never extend authority. |
| Budgets | Finite operation attempts and bounded correction cycles, including any permitted retries, authorized test reruns and CI reruns. No unspecified retry or correction budget is inferred. |
| Checkpoint and completion | Last verified lifecycle phase, expected next trigger and operation, exact evidence identities, dispatch/consumption facts and the required terminal outcomes. |

Missing or conflicting required authority blocks execution. Known validity expiry or no remaining budget for a required next operation is `AUTHORITY_EXHAUSTED`. A successful last permitted attempt may still be verified read-only within valid authority. Conflicting or unprovable authority is `STOP_TERMINAL`. A verified Founder cancellation is `CANCELLED`. If an in-flight effect cannot be resolved, safety takes precedence and the outcome is `STOP_TERMINAL`, even if authority has also ended.

Routine authorized transitions require verification, not another Founder approval. Changed scope, effects, validity, budgets, ownership rules or Host permission requirements require a new exact Founder decision. Fresh admission verifies an existing permission; it cannot manufacture one. This contract grants no Issue or PR metadata write permission.

### Work Order state and legal transitions

These states describe the execution status of the existing lifecycle. They do not add another Source workflow or replace its candidate, delivery, CI, review, integration or maintenance phases. `AUTHORIZED` records verified Work Order approval before execution admission. `RUNNING` means admitted work within that approval. It is not a blanket effect permit.

`WAITING_EVENT` means a named, expected external dependency is pending, authority remains valid, and no unresolved consequential dispatch exists. A pending check or an expected Reviewer response can qualify. For existing non-adopting contracts, retain their existing HOLD mapping and conditions. For expressly adopting Recovery, a recoverable pre-effect HOLD is a gate disposition within AUTHORIZED or RUNNING under the adopting Recovery contract; it is not a new state or an automatic transition into WAITING_EVENT. An unsafe or contradictory admission cannot be relabeled WAIT. Expected TDD RED stays within the authorized development cycle.

Only the following transitions are legal:

| From | To | Required condition |
| --- | --- | --- |
| `AUTHORIZED` | `RUNNING` | Exact authority and all applicable admission predicates pass. |
| `RUNNING` | `RUNNING` | The next authorized operation or bounded correction passes its own effect boundary. |
| `RUNNING` | `WAITING_EVENT` | The checkpoint names the pending dependency, trigger, next operation and current evidence; dispatch state is resolved. |
| `WAITING_EVENT` | `WAITING_EVENT` | The dependency remains pending, or a duplicate/stale event adds no valid evidence. No effect or budget extension occurs. |
| `WAITING_EVENT` | `RUNNING` | The exact trigger is verified against live authoritative state; checkpoint, authority, ownership and applicable safety predicates still pass. |
| `RUNNING` | `COMPLETED` | Every authorized required outcome has verified terminal evidence, including separately granted postmerge release when required. Merge readiness alone is insufficient. |
| Any nonterminal state | `STOP_TERMINAL` | Safety, identity, authority or consequential completion is invalid or cannot be proven; or an operative rule requires terminal STOP. |
| Any nonterminal state | `CANCELLED` | The Founder cancels this authorization and no unresolved effect remains. |
| Any nonterminal state | `AUTHORITY_EXHAUSTED` | Known validity expires or the next required operation/correction exceeds its budget, with no unresolved effect. |

All unlisted transitions are forbidden. In particular, there is no direct `AUTHORIZED` to `WAITING_EVENT` or `COMPLETED`, no event-driven completion from WAIT, and no exit from any terminal state. `COMPLETED`, `STOP_TERMINAL`, `CANCELLED` and `AUTHORITY_EXHAUSTED` allow read-only verification of their receipts, never effect replay. A fresh Founder decision creates distinct authority and admission; it does not reopen the old execution or restore a consumed grant.

### WAIT, RESUME and RETRY

WAIT suspends execution for the named dependency. RESUME verifies that dependency and continues to the next still-authorized operation. RETRY repeats an attempted operation, including an unsuccessful attempt. RETRY requires an explicit permission, remaining attempt budget and a new fully verified effect boundary. Resume does not reset a budget, repeat publish, rerun CI, reapply a correction or replay a checkout transition.

An authorized new correction for a failed candidate is a new bounded correction cycle with retesting, new Hn and fresh independent review. It is not permission to repeat a previous failed Git command. Expected RED followed by GREEN and REFACTOR retains the existing TDD semantics; required tests must pass before candidate review and delivery. Neither a generic correction instruction nor this extension supplies unbounded cycles.

### Checkpoint identity and trigger contract

A checkpoint uses the existing authorized task record or session evidence, not a new database or registry. Its minimum identity binds the Work Order version and approval, repository/Issue/PR, lifecycle phase, Host/checkout/owner, branch and H/tree/B/G or M as applicable. It also identifies the last completed operation, any committed dispatch, grant and attempt consumption, the expected dependency, next permitted operation and remaining bounds. Only relevant material inputs belong in the checkpoint; secrets and single-use Guard proof payloads never do. For expressly adopting Recovery, include the exact frozen-patch parent and sorted path/mode/raw-blob identity before commit, then the resulting commit identity; bind named operator/effect and handoff evidence as applicable.

An event is a hint to inspect live state. Event delivery ID or timestamp alone cannot prove freshness, Reviewer identity, authority or operation completion. The checkpoint's operation identity determines whether work was already dispatched or completed. Manual notification and Host continuation use the same verification contract.

| Observed trigger | Evidence required before continuation | Permitted next boundary |
| --- | --- | --- |
| CI reports SUCCESS | [Required CI evidence](#required-ci-evidence) on exact current PR H. Old, cancelled, superseded or unrelated runs do not qualify. | Reconcile final review and current-base integration. CI cannot permit publish, merge or a CI rerun. |
| Independent Reviewer evidence arrives | Genuine distinct native identity, complete candidate, adopting Recovery frozen patch, or final-head diff as applicable, exact immutable inputs, verdict, actual Host permissions and before/after no-mutation evidence. | Candidate PASS permits Root provenance verification and the matching Guard. Adopting Recovery patch PASS permits verification of the reviewed identity and applicable authorized stage/commit boundary, not automatic dispatch. Final PASS permits readiness reconciliation. FAIL permits only an explicitly budgeted in-scope correction; missing evidence remains pending only when safely obtainable under existing authority. |
| Bounded Writer correction completes | Same exclusive Writer, authorized paths/effects, cycle budget, passed required local tests and new immutable Hn where candidate review is required. | Fresh candidate review before guarded delivery, or fresh frozen-patch review before stage/commit for expressly adopting Recovery. Old-H review and CI cannot qualify. |
| PR appears merge-ready | Exact live H/base/full diff, current [required CI evidence](#required-ci-evidence), independent final-head review, positive current-base integration and all adopted blockers reconciled. | Ready for Founder decision. The Agent cannot perform or infer protected merge. |
| Founder merges the exact PR | Live merged PR and destination, authenticated Founder merge evidence under the operative authority model, actual M and covered H/diff. A synthetic test merge SHA is not M. | Observe merge; wait for exact-M check if pending. No checkout mutation follows from the event alone. |
| Exact merge evidence is complete | Verified Founder merge and [required CI evidence](#required-ci-evidence) on actual M, plus the original explicit unused objective-specific postmerge grant. | Fresh Postmerge Maintenance admission, including a positive current-custody handoff and new exclusive Maintenance ownership. Admission and dispatch remain separate. |

Changed H withdraws all dependent old-H CI, review, receipts and integration evidence. Same H does not rescue a review with wrong base, diff, material inputs, permissions or oracle. Protected-base drift withdraws readiness until independent review equivalence or fresh review and positive current-base integration are verified. Revalidation permits only authorized checks and effects within remaining budgets. Expected missing replacement evidence may WAIT; unsafe drift, current-window interference or a required terminal STOP cannot. No event authorizes merge, base repair, push or rerun to restore readiness. For expressly adopting Recovery, changed frozen patch, parent or material inputs also withdraw dependent precommit review and check evidence; verify the reviewed patch-to-commit identity before publication.

### Dispatch, idempotency and grant consumption

Each consequential operation has a stable task-local identity binding its grant/version, action, actor, target, expected pre-state and attempt ordinal. A duplicate event cannot create a new identity for the same effect. The existing authorized record distinguishes not dispatched, committed dispatch, verified completion and terminal uncertainty. These are facts about an operation, not another workflow service.

Before dispatch, all relevant authority, Host, ownership, WIP, locks, refs, fixtures, data and operation predicates must pass. Use Guard, provenance and single-use proof requirements on their applicable routes. Correlate concrete current-window index, ref, lock, WIP and command evidence. Directory mtime alone does not establish a Git effect. Reuse unchanged observations within the same admission when no relevant change has intervened. The dispatch boundary commits that operation's attempt and any dispatch-bound one-shot before or when the command is released, even if the process never starts. Missing reliable dispatch evidence prevents further effects. This procedural rule makes no atomic or exactly-once delivery guarantee.

Duplicate or delayed events cause live verification without a repeated mutation. A verified completed operation is read back, not reissued. A different event ID for the same H or operation does not reset consumption. Later push is a distinct authorized operation; publish is never repeated on an already-published branch.

A crash before dispatch permits continuation only if evidence positively proves no command was released and no pending actor/effect remains. A committed dispatch record still spends the attempt, even when no process started; repeating that operation requires explicit remaining retry authority. Read-only reconciliation may establish exact completion and continue to the next authorized boundary. Proven failure permits RETRY only under explicit remaining retry authority. Unknown dispatch or unknown Git completion produces `STOP_TERMINAL` with no redispatch, automatic repair or inferred success. Matching refs alone do not prove the authorized actor/effect.

The existing postmerge one-shot remains separate. Terminal PASS, including a verified no-op, or terminal STOP consumes it. It cannot be reused on resume, under another session, after cancel/expiry or after an apparent recovery. A pre-dispatch WAIT does not spend an unused grant only when the exact grant permits nonterminal waiting and positive no-dispatch evidence exists. The existing narrowly authorized pre-commit-hold exception retains its own bounds; this extension does not broaden it. No new blanket hold exception applies to historical grants.

After merge, the Orchestrator verifies either attributable outgoing Implementation Agent release with command accounting or Founder-controlled current quiescence with positive Orchestrator corroboration of current task and effect state. It then separately admits an exclusive Maintenance Agent under the original unused grant with fresh Host/ref/lock/WIP/ancestry checks. A completed event before that window may retain `HISTORICAL_ACTOR=NOT_VERIFIED` while current custody is independently proven. Unexplained current-window interference or unresolved dispatch remains STOP. Verify the authorized release or no-op before completion. A required release with no available grant remains unresolved.

### Native Host capability boundary

| Continuation form | Contract and limitation |
| --- | --- |
| Manual resume | Founder manually returns control to the session. Existing unchanged authorization can be reused after verification; the message grants no implicit retry, new operation or permission. |
| Supported same-session continuation | An actually available Host continuation can continue the admitted task after the same checks. Session existence alone proves no background persistence or wake-up capability. |
| Fresh-session continuation | Reconstruct exact authority, checkpoint and consumption from attributable evidence, then perform fresh applicable admission and positive current-custody checks. Missing current custody or unresolved dispatch blocks effects. A transcript alone cannot transfer custody. |
| Automatic GitHub-event wake-up | `AUTO_WAKE=NOT_VERIFIED` without actual task-bound Host evidence. This design adds no webhook, daemon, polling service, adapter, persistent state database, auto-spawn or Host configuration. Unattended execution is deferred even if a future Host exposes wake-up. |

Host capability and task-authorized effects are separate evidence. No routine authorized transition adds an approval step, but no contract can enlarge actual permissions or bypass Root controller-only and distinct Reviewer requirements. Under a sequential, no-subagent Work Order that lacks direct Writer admission, the output is a proposed patch for Founder application. A specification-authoring session is not Native Writer or Reviewer admission.

### Proposed safety and regression acceptance criteria

These are prospective Event-Driven criteria. They neither replace adopted Issue AC nor claim implementation, fixture execution or Native acceptance. Structural oracles inspect the complete authority and effect boundaries. Behavioral oracles observe dispatch count, exact identities, consumed attempts and preserved state in separately authorized isolated fixtures or real tasks. No negative test targets the live checkout.

| ID | Scenario and observable oracle |
| --- | --- |
| ED-01 | Valid unchanged Work Order waits for CI, then resumes to the next authorized phase with zero additional approval requests. Wrong-version, generic same-account approval, expired or superseded authority causes zero effect dispatch; known expiry ends `AUTHORITY_EXHAUSTED`. |
| ED-02 | Pending CI and expected Reviewer evidence enter WAIT with the named checkpoint. An unsafe lock, ownership conflict, repository mismatch or current-window interference terminates before effects. A later green event cannot resume terminal STOP. |
| ED-03 | Manual resume, duplicate success and failed-command notification never repeat the previous operation. An explicitly authorized retry spends the next finite attempt; no retry permission or exhausted budget produces zero redispatch. Expected TDD RED remains development evidence; failing required tests block candidate review and delivery. |
| ED-04 | Duplicate, delayed, reordered and differently identified events for the same operation produce at most its one authorized dispatch. A completed publish is never republished. Unrelated PR/repository events cause zero dispatch and no phase advancement. |
| ED-05 | H1 CI/review cannot qualify H2. Same-H wrong check identity, stale verdict or changed material inputs cannot qualify. Base drift withdraws readiness until valid review equivalence or fresh review and positive current-base integration exist. No automatic rerun or repair occurs. |
| ED-06 | Dispatch consumes its attempt even when command start is absent. Verified no-op/PASS and terminal STOP consume postmerge one-shots. Resume and fresh-session admission cannot restore them; a permitted pre-dispatch WAIT must prove zero released commands. |
| ED-07 | A proven pre-dispatch crash can continue after fresh verification. Proven completed dispatch advances without replay. Unknown dispatch, unresolved actor or unknown Git completion terminates with zero redispatch. Verified failure alone never grants retry. |
| ED-08 | Candidate review PASS cannot bypass matching Guard; final review cannot be replaced by candidate PASS. Wrong Reviewer identity or missing no-mutation evidence blocks delivery/readiness. A bounded correction produces new tested Hn and fresh candidate evidence, without an extra approval inside its original bounds. |
| ED-09 | Merge-ready events cause zero Agent merge effects. Unmerged PR, synthetic merge SHA or wrong-M check causes zero checkout effects. Verified Founder merge plus exact-M PASS and unused grant enables only fresh Maintenance admission. |
| ED-10 | Prior Writer still owning checkout, no positive new Maintenance owner, consumed grant, unsafe WIP/ancestry or missing exact-M evidence blocks release. Valid fresh admission can release once under the unused grant; required readback determines completion. Original D1/WAL/SHM, secrets and unrelated WIP remain unchanged. |
| ED-11 | Host evidence labels manual, supported same-session and freshly admitted continuation separately. With no task-bound auto-wake proof, `AUTO_WAKE=NOT_VERIFIED`; no automatic session, service, permission change or infrastructure appears. No-subagent authoring returns a patch when direct writing is unavailable. |
| ED-12 | Full affected-diff inspection preserves the canonical `MANDATORY_PRE_PUBLISH` sequence for new Source work, pre-activation task requirements, TDD, consumed grants, historical terminal receipts, HARNESS_RECOVERY and unrelated Issue isolation. No old task migrates and no new Source task selects PR-first fallback. |

Actual Native behavioral PASS requires task-bound observations of the relevant continuation, identities, dispatch and no-mutation evidence. Static documents, fixture tests and CI cannot establish it. Unobserved outcomes remain `NOT_VERIFIED`; unmeasured efficiency remains `NOT_MEASURED`.
