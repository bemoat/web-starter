<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## Founder constitutional governance amendments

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

Default execution mode is NORMAL.

HARNESS_RECOVERY applies only to a fresh, exact Founder-approved Work Order recorded in the owning Issue. It must explicitly select HARNESS_RECOVERY and identify the repair target, allowed paths/effects, fixture boundaries, one exclusive Maintenance Writer, a distinct independent Reviewer, bounded attempts, and delivery ownership. An existing NORMAL Work Order does not migrate into Recovery. Agents cannot self-activate Recovery or reuse consumed authority.

For that Recovery Work Order only, this entry supersedes the NORMAL Root/Child orchestration, PStack Stage A/B, NORMAL task-specific AC admission procedure, and NORMAL guarded feature-start/SOURCE_MUTATION_ALLOWED sequence. NORMAL L1 must not be reapplied as Recovery admission. This exception does not waive the Safety kernel, Host/ownership/WIP/lock checks, data isolation, independent review, or protected-branch requirements.

For exact future Recovery Work Orders expressly adopting the lawfully activated MVSH decision, use the adopting Recovery contract in [Execution Lifecycle Spec](docs/specs/execution-lifecycle.md) for operator assignment, effect-specific admission, sequential custody, HOLD/WAIT/CORRECT/terminal dispositions, evidence reuse and reviewed patch identity. Use the Git Delivery Skill for observations and delivery. The non-adopting Recovery procedures and requirements in this section remain operative for their applicable Work Orders; no existing grant migrates. The common safety, independent review, isolated-fixture, raw-Git and protected delivery requirements below apply to both routes except for the expressly scoped operator and disposition differences.

For non-adopting Recovery, retain the existing flow: evidence-based triage -> lightweight admission -> guarded start or exact reuse -> scoped fix and focused regression -> independent patch review -> guarded stage/commit -> guarded publish/push and PR -> exact-head CI -> independent final-head review and current-base integration -> Founder merge. For expressly adopting Recovery, use the same required outcomes and the Spec's operator-specific sequence; authorized start or exact reuse, Source admission and verified custody precede repair.

The Reviewer must be distinct from the Maintenance Writer, inspect the full affected diff and relevant positive/negative regression oracles, and record actual identity, Host permissions, findings, and before/after no-mutation evidence. The Reviewer must not mutate Source, tests, generated output, Git, fixtures, databases, data, or PR state; Issue/PR metadata writes require separate authority. Unobservable required evidence remains NOT_VERIFIED, never PASS.

Formal RCA is required only when a root cause is supported by evidence. Unverified causes remain hypotheses. Bounded in-scope fix/retest iterations are permitted only as explicitly approved.

Preserve Founder authority, repository identity, actual Host permissions, exclusive checkout ownership, all WIP, Git lock safety, secrets/D1/Cloudflare isolation, and required GitHub protection. Block the affected effect when a required predicate is unsatisfied. Apply the Safety kernel's disposition rule below. Historical STOPs and consumed Work Orders remain consumed; only a fresh exact Founder grant permits another attempt.

The Maintenance Writer may edit only approved paths and perform only the recorded effects. Agent-operated Recovery Git effects require the fixed-operation Runner and matching protected Guard in the Git Delivery Skill. Root independently reconciles authority and review evidence, and the invoking Writer independently checks those bindings; the process route and deterministic checks do not authenticate actors or establish atomic grant consumption. For an adopting repair-only Writer or Reviewer, apply only the observation and effect predicates relevant to that actor's actual operations; use the Spec and Skill for verified state evidence reuse. Explicitly authorized disposable local test fixtures may perform isolated Git initialization, commits, switches, and local-remote effects solely for regression testing. They must not use canonical Git metadata, production credentials, or real remotes. Use the Git Delivery Skill's bounded probe for supported local admission observations. The prospective ordinary raw-read policy removes a flag-only hard gate for `GIT_OPTIONAL_LOCKS=0`; this does not make raw Git reads side-effect-free. Until this policy is operative on protected `dev`, agents continue to set the flag on every raw checkout Git process. The protected opening probe and Guard continue to require it.

For non-adopting Recovery, ordinary delivery is Agent-driven only when the exact Work Order and actual Host permit it. If the normal Guard or Native provenance route is broken or demonstrably unavailable, the Founder may personally use a separately authorized bounded manual delivery path; no Agent may execute or authorize that exception. For expressly adopting Recovery after lawful activation, the exact Work Order may instead preselect the lawful Founder-personal route under the Git Delivery Skill and lifecycle Spec; this creates no exception for an Agent and cannot authorize delivery of its own candidate policy. Before every canonical Git effect verify repository/origin/push destination, exact branch/base/HEAD, one worktree, ownership, WIP, locks, expected effects, and non-force behavior. Apply the applicable executable, configuration and effect predicates in the Skill. Record dispatch before release and never replay an unknown or consumed attempt. Block any effect whose safety predicates fail; use the applicable disposition contract, never bypass a failed predicate. Never report Guard PASS without an actual Guard PASS. Agent self-edit requires an immutable pre-edit protected Guard and Runner with verified import closure; a candidate cannot authorize its own delivery.

Required PR evidence includes App15368 check=PASS on the exact final HEAD, an independent full-diff final-head review with no-mutation evidence, and positive current-base integration proof. Any changed HEAD invalidates dependent review/CI evidence. Base drift withdraws readiness until integration and review equivalence are verified. Founder alone merges protected branches. Verify exact merge SHA and its required check before any separately authorized postmerge checkout release. Never claim Native behavioral PASS from deterministic tests, CI, or self-report alone.

All other tasks follow NORMAL execution below.


# Repository entrypoint

This is a Next.js 16 and Payload 3 application on Cloudflare Workers. `package.json`, `pnpm-lock.yaml`, `.node-version`, and configs own versions and commands.

| Path | Purpose |
| --- | --- |
| `src/app/(frontend)/`, `src/app/(payload)/` | Public site and Payload admin |
| `src/collections/`, `src/lib/` (SEO), `src/payload.config.ts` | Payload schema, SEO, and app helpers |
| `src/migrations/`, `tests/int/`, `tests/e2e/` | Database changes and integration or browser tests |
| `wrangler.jsonc`, `playwright.config.ts`, `vitest.config.mts` | Worker bindings and test configuration |


Choose focused checks only when their effects are authorized.

**NORMAL mode admission:**

Read the bounded [L1 Admission Kernel](docs/engineering/executor-guide.md#l1-admission-kernel) before Child admission or any Source, test, Git, or database mutation. Read only task-triggered L2 sections before their effects.

Before the first checkout-directed Git observation in NORMAL admission, read the bounded L1, the Admission procedure, and the Git Delivery Skill’s bounded-observation section. Reconcile live task authority and establish the applicable Host and opening custody and dispatch facts. Verify the protected probe and record `LOCAL_IDENTITY_VERIFIED` for the selected Node and Git executables under the Skill’s opening requirements. Use the Skill’s bounded, read-only `snapshot` with `GIT_OPTIONAL_LOCKS=0` as the first checkout-directed Git observation. If its prerequisites cannot be verified or the probe refuses, apply the Work Order’s STOP rules without substituting raw Git. This local identity standard applies only to the opening snapshot. Consequential Git Flow actions require the existing Guard and all applicable safety checks.

In HARNESS_RECOVERY, follow the Recovery route above and the shared Safety kernel instead.

For an exact Work Order adopting bounded event-driven execution, use the [Execution Lifecycle Contract](docs/specs/execution-lifecycle.md#event-driven-execution-v1) and triggered Executor guidance for WAIT, Resume and terminal STOP. An event grants no authority or retry. This routing does not alter NORMAL admission or HARNESS_RECOVERY.


## Root Chat is CONTROLLER-ONLY

This section applies to NORMAL mode only. In HARNESS_RECOVERY, the authorized Maintenance Writer follows the recovery route above without NORMAL Root/Child orchestration.

Root never writes Source, tests, generated files, or Git state, commits, or publishes PRs. Use one physical checkout and one exclusive native Child for authorized effects. Admit a NORMAL Source Writer only after the common safety and Source-specific PStack gates pass. For checkout-only `NON_SOURCE` postmerge maintenance, admit an exclusive Maintenance Child under the [checkout-release procedure](docs/engineering/executor/checkout-release.md). Stop if no eligible Child can run.

An Independent Reviewer is a native Child Reviewer instance distinct from the Writer Child. The Writer and Reviewer may share the same Root session, execution Host, and GitHub account. The Reviewer inspects the immutable final PR HEAD and full PR diff and makes no Source, test, generated-output, Git, database, data, or PR mutation. Record both Child identities, the actual Host and permissions, the exact base and head SHAs, findings, verdict, and before-and-after no-mutation evidence. `workspace-write` is not read-only. Admit an optional read-only Solver only when the Work Order permits.

When an observed STOP is evidenced as false, unsupported, or contradictory, or an actual unexpected hazardous event occurred, read `.agents/skills/postmortem/SKILL.md` at the next safe checkpoint for the Issue-scoped receipt and RCA threshold. Contain the STOP and escalate serious risk immediately; do not preload the Skill or invoke it for ordinary expected STOPs.


## Canonical execution checkout and custody

At most one physical checkout may be designated and active as the canonical
execution checkout for this repository at any time. The one physical checkout
rule, including the model sheet cap, applies to that execution checkout.
It must contain one Git worktree. At most one exclusive Source Writer may
hold custody at a time. Existing exclusive custody rules for Recovery and
checkout maintenance continue to apply.

The parked Issue #35 checkout remains in place under exclusive Founder
custody. Its files, refs, Git metadata, dependencies, WIP and data are
outside active execution scope. Use its recorded Issue custody evidence.
Any return to execution requires an explicit Founder decision ending the
park and fresh applicable authority and admission.

The Founder designates the canonical execution checkout in the owning Issue
by exact realpath, repository identity, effective fetch and push destination,
Host, and protected base SHA. Any standalone clone used for execution must
have independent Git storage, including its index, refs and object store,
and independent dependencies and data. The clone must not be a linked
worktree or share mutable state with a parked checkout.

Before a change of designation, record the outgoing checkout, its last
verified refs and WIP, and the custody handoff. Positively verify that its
Writer and any other mutation custodian have stopped and released execution
custody and that no competing actor, lock, operation or unresolved dispatch
remains. Preserve the outgoing checkout in place. Link the previous
designation and custody record from the new designation. Resolve conflicting
or missing evidence under the applicable disposition before activating the
incoming checkout. Never replay an unknown dispatch.

Before the first effect on the incoming checkout, verify actual Host
permissions, repository and ref identity, isolation, WIP, locks, dispatch and
exclusive custody under the applicable admission procedure. Bind the exact
Work Order and actual operator to that checkout. A verified designation may
carry forward to later Work Orders while its facts remain valid, with fresh
applicable task admission. Designation and custody records grant no
checkout creation, Git, Source, data, checkout release or retry authority.
They do not change Host restrictions, Guard, independent review, required
CI, current-base integration or Founder-only protected merge.


## Safety kernel

- The live task Issue and Founder-approved Work Order define permitted files, operations, owner, and environment. Skills define how to perform approved work. An open Issue, PR, parent task, prior approval, or instruction-source branch does not expand scope.
- `.agents/harness-policy.json` is the canonical semantic Registry for `HP-GIT-001…005` and `HP-PRE-001`; `.agents/harness-policy.ts` validates its exact schema and evaluates observed facts. Consumers reference those rule IDs instead of copying rule values. A policy `ALLOW` classifies facts and never grants Founder task authority or overrides Host, ownership, WIP, protected-data, Guard, or GitHub controls.
- Preserve tracked, untracked, ignored, and generated WIP. Do not overwrite, remove, move, stash, reset, clean, or repair work you do not own. Authorized local development tasks and tools may read the exact repository-root `.env` as task-relevant input, including through `dotenv/config`. Do not disclose values in prompts, logs, GitHub, or receipts; do not hash, copy, move, modify, stage, commit, or delete the file. Other `.env*` variants and production credentials remain protected.
- Keep the preserved D1 database and its WAL and SHM files closed and unchanged unless a distinct Founder-approved operation expressly names them. Do not access remote Cloudflare, production, migrations, or deployments without separate authority.
- Verify actual Host permissions and approval behavior. `auto_review` does not grant Full Access. Do not escalate, add adapters, enable hooks, install PStack, or change Host configuration.
- Do not add instruction files, CI, dependencies, plugins, hooks, loaders, routers, or other files outside the approved Work Order.
- For NORMAL, non-adopting Recovery and separately authorized checkout release, retain the applicable existing STOP and preservation rules on missing authority, checkout, ownership, Host permissions, provenance, WIP, data identity, scope, CI, or Reviewer independence. For expressly adopting Recovery, block the affected effect and preserve state when a required predicate is not satisfied; classify recoverable deficiencies and terminal outcomes under the activated lifecycle Spec. Missing evidence never grants mutation permission. Invalid or unprovable authority, unsafe state, actual required-operation denial, unresolved consequential dispatch and other governing terminal conditions remain fail-closed terminal STOP. Do not broaden HOLD to historical or consumed grants or separate checkout-release one-shots.

## Load only relevant guidance

| Work | Read |
| --- | --- |
| Task admission, Host, WIP, PStack, command effects | NORMAL mode: [bounded L1 Admission Kernel](docs/engineering/executor-guide.md#l1-admission-kernel) first; read only task-triggered L2 sections before their effects. HARNESS_RECOVERY follows its separate route and shared Safety kernel. |
| Separately Founder-approved native engineering Work Order | At actual task start, capture T0 `ROOT_START` using the available UTC clock, or record `NOT_MEASURED` if unavailable. Read the [Native Timing Checkpoint Guide](docs/engineering/native-timing.md) before Preflight, PStack Stage A, or Child spawn. Follow its T1–T5 and later delivery checkpoints. Publish bounded receipts only through an already-authorized GitHub Connector to the owning Issue, after reconciling live authority and checking for duplicates. Read each receipt back. Timing is observation-only and nonblocking. It grants no Source authority, replaces no admission checks, and weakens no safety gate. Do not load the guide for unrelated chats or unapproved tasks. |
| Git, refs, or PR delivery | [Git Delivery Skill](.agents/skills/git-delivery/SKILL.md) |
| Cloudflare, D1, R2, or bindings | [Cloudflare Safety Skill](.agents/skills/cloudflare-safety/SKILL.md) |
| Payload schema or API | [Payload Skill](.agents/skills/payload/SKILL.md) and its relevant reference |
| Wrangler | [Wrangler Skill](.agents/skills/wrangler/SKILL.md) and its relevant source guide |
| Code or review | Verified selected PStack Skill and the relevant framework guide |
| ChatGPT Dispatcher or Architect | Protected Loader, root, and only selected role Guide at one immutable SHA |
| Test changes | Read the [Good Test Authoring Contract](docs/engineering/executor/implementation.md#good-test-authoring-contract) before editing, consolidating, or retiring a test. |

The [model sheet](.agents/pstack-models.md) owns model and effort preferences. Record `NOT_OBSERVABLE` when Host evidence is unavailable. `package.json` owns scripts. CI and the active ruleset own checks and branch protection. The protected Loader and selected role Guide own ChatGPT Project bindings and workflow.

## Delivery

For NORMAL Agent delivery, the Git Delivery Skill owns the pinned Git Flow executable and version; follow its matching admission Guard before each start, publish, or push. For HARNESS_RECOVERY, use the operator-specific route and applicable protected requirements in the Recovery entrypoint, lifecycle Spec and Git Delivery Skill. This does not authorize an Agent to bypass Guard, force-push, finish against protected branches, merge, or deploy. Protected GitHub checks and Founder-only merge remain mandatory in both modes.


### Native-first NORMAL delivery

After this amendment is lawfully activated at a verified protected merge and the activation boundary is recorded in Issue #108, Native-first is the prospective default for new NORMAL Source objectives. The existing controller-only Native Root may clarify the objective through context-first Grill/Plan using task-relevant protected repository and Issue reads, prepare the exact versioned Work Order, receive the Founder's explicit decision directly, and record the delegated attestation in the owning Issue. Do not require a separate ChatGPT Dispatcher or a mandatory planning ceremony.

Before Source approval, Root may create or manage only the objective's GitHub Issue metadata (including the proposal and decision record) through an existing authorized Connector when the Founder expressly authorizes those metadata effects. This separate permission grants no Child admission, Source, test, local Git, ref, PR, CI, database, deployment, or merge authority. Read back Issue changes; reconcile existing objectives and avoid duplicates. GitHub Issues are the durable authority record, not an authority grant by themselves.

For each new NORMAL SOURCE Work Order explicitly adopting this Native-first route, the Founder must approve the exact version and scope directly. Root records and reads back the attributable direct Founder decision, exact Work Order reference/version, permitted scope/effects, exclusions, validity, finite bounds and any amendments or supersession in the owning Issue. Root must not self-approve, infer approval from a GitHub account or generic text, or treat its proposal or attestation alone as Founder authority. Apply the same provenance and fail-closed standard as Dispatcher attestation; no cryptographic human-authorship or runtime identity claim without evidence.

For these expressly adopting Work Orders only, this subsection supersedes exclusive Dispatcher preparation and attestation assignments in this entrypoint and referenced guidance. References to Dispatcher preparation, recorded Dispatcher attestation and the associated handoff are satisfied by the equivalent authorized Native Root preparation, direct Founder decision attestation and reconciliation; no other gate, actor requirement or effect authorization is superseded. Root remains controller-only: coordinate admission, the one exclusive Writer, distinct independent Reviewer, bounded corrections, Git/PR delivery and CI under the existing procedures; never perform Writer effects or merge. Retain single-session NORMAL delivery and lawful bounded continuation without duplicate approvals for unchanged authorized effects.

Verify the actual Native Connector availability, authorized Issue read/write, durable readback and direct Founder-decision attestation on genuine work; do not infer capability from a tool name, prior receipt, static text or CI. If unavailable or unprovable, block the affected operation and use the existing Dispatcher-mediated route only with valid applicable Founder authority, no silent grant migration or uncertain-effect replay. The ChatGPT Dispatcher is no longer a mandatory routine participant after lawful activation; retain it for legacy/non-adopting Work Orders and capability fallback. ChatGPT Architect remains available for on-demand consultation. Existing HARNESS_RECOVERY, postmerge checkout-release, independent review, exact-head and exact-merge CI, current-base integration, Founder-only merge, historical debt and consumed-grant requirements remain unchanged.

### Canonical NORMAL Source workflow

Every newly approved NORMAL `SOURCE` Work Order must explicitly select `MANDATORY_PRE_PUBLISH`. Dispatcher prepares that selection and Root verifies it against the recorded Founder activation boundary. Missing or conflicting authority means HOLD/STOP. PR-first and Pilot are not workflow options for new Source tasks. There is no automatic fallback.

The existing `harness-maintenance` profile is an eligible capability only after the Founder-selected profile and the active Host permissions are independently observed; its name or configuration grants no task or Git authority. NORMAL use must have a fresh Founder-approved NORMAL `SOURCE` Work Order selecting `MANDATORY_PRE_PUBLISH`, with the exact editable and staging manifest, Writer, independent Reviewer, permitted effects, and finite correction budget recorded. Root remains controller-only, and the normal admission, PStack, lifecycle, Guard, GitHub, and Founder-only merge requirements still apply. `HARNESS_RECOVERY` follows its separate approved route and does not convert into NORMAL maintenance.

The [Execution Lifecycle Contract](docs/specs/execution-lifecycle.md) defines the single lifecycle and its immutable evidence:

1. The Writer implements only approved Source changes. TDD applies when selected or required by the Work Order; it is not mandatory for every task.
2. Required authorized local tests must pass before the Writer commits immutable candidate Hn for independent review.
3. A distinct native Reviewer checks the complete candidate diff, relevant tests, Host permissions and before/after no-mutation evidence.
4. On `PRE_PR_REVIEW_FAIL`, the same Writer corrects, retests, commits a new Hn and obtains fresh independent review. Missing, failing or stale candidate evidence blocks Publish/Push.
5. On `PRE_PR_REVIEW_PASS`, Root verifies Reviewer identity, provenance, immutable Hn and required evidence. The matching existing Git Delivery Guard must then pass before first Publish or any later Push.
6. Create or update the PR, require exact-head App15368 CI PASS, independent final-head review and positive current-base integration, then hand off for Founder-only protected merge.

Work Orders explicitly approved before the recorded activation retain their exact authorized delivery requirements. This compatibility does not grant new tasks a legacy or Pilot option and does not retroactively require an unavailable candidate verdict. Preserve existing PRs, consumed grants, historical STOPs and acceptance evidence. The Guard's retained legacy protocol support does not select task authority.

Candidate and final-head review remain separate stages. `NATIVE_BEHAVIOR=NOT_VERIFIED` until actual Native evidence exists. `HARNESS_RECOVERY` and Postmerge Maintenance remain separate safety/maintenance processes with their existing authority and semantics.

For maintenance-profile work, each permitted candidate correction stays with the original Writer and within the Work Order's finite budget. Every changed candidate requires fresh applicable checks and independent review. Before a local stage or candidate commit, verify and record the exact authorized path set, Writer identity and provenance, task authority, Host, custody, WIP, locks, and pending-effect state; read back the staged diff and resulting candidate against that manifest. A profile, candidate, receipt, proof field, or non-denial result cannot authorize another operation or bypass the protected Guard.

Read GitHub back after each Issue, PR, ref, CI, or review change. Require App15368 `check=PASS` on the immutable final PR HEAD, then an independent review under the currently operative policy. The Founder alone merges protected branches. Follow the approved conditional checkout-release clause only after verified Founder merge.
