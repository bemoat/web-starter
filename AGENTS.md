<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## Founder-Controlled Harness Recovery

Default execution mode is NORMAL.

HARNESS_RECOVERY requires explicit Founder authorization for this mode, the exact Issue/Work Order, allowed files/effects, one exclusive Maintenance Writer, and bounded repair attempts. Record the authorization in the owning GitHub Issue and verify it before edits. Agents cannot self-activate this mode; prior STOPs and consumed Work Orders grant no authority.

In HARNESS_RECOVERY, bypass only the NORMAL Native Root/Child orchestration, PStack Stage A/B, frozen AC ledger, and NORMAL Source-admission sequence. Use this flow instead:

Triage / reproduce -> scoped fix -> focused regression tests -> independent non-writing patch review by a Reviewer distinct from the Maintenance Writer -> PR -> exact-head CI and independent non-writing final-head review -> Founder merge.

Formal RCA is required only when a root cause is supported by evidence. Unverified causes remain hypotheses. Bounded in-scope fix/retest iterations are permitted only as explicitly approved.

Always preserve Founder authority, repository identity, Host permissions, exclusive checkout ownership, WIP and Git safety, secrets and D1 isolation, required Git delivery controls, CI, and Founder-only merge. No Agent may bypass a failed Guard or authorize its own delivery exception.

In HARNESS_RECOVERY, the Maintenance Writer may edit only Founder-approved files on a Founder-prepared topic branch. Agents must not mutate canonical repository Git state, create/switch branches, commit, push, or merge. Git mutations inside explicitly authorized disposable local test fixtures are allowed only for isolated regression tests, never against the canonical checkout or real remotes. All Agent-controlled read-only Git probes must use GIT_OPTIONAL_LOCKS=0. The Founder alone performs and records canonical Git/PR delivery under separate authorization after checkout, ownership, WIP, ref, and lock verification. Independent final-head review and exact-head required CI remain mandatory. Never claim Guard or Native delivery PASS without observed evidence.

Unsafe or unverified state requires STOP. Historical STOPs and consumed Work Orders remain consumed.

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

In HARNESS_RECOVERY, follow the Founder-Controlled Harness Recovery route above and the shared Safety kernel instead.


## Root Chat is CONTROLLER-ONLY

This section applies to NORMAL mode only. In HARNESS_RECOVERY, the authorized Maintenance Writer follows the recovery route above without NORMAL Root/Child orchestration.

Root never writes Source, tests, generated files, or Git state, commits, or publishes PRs. Use one physical checkout and one exclusive native Child Writer. Admit the Child only after task authority, Host, ownership, WIP, and PStack gates pass. Stop if no eligible Child can run.

An Independent Reviewer is a native Child Reviewer instance distinct from the Writer Child. The Writer and Reviewer may share the same Root session, execution Host, and GitHub account. The Reviewer inspects the immutable final PR HEAD and full PR diff and makes no Source, test, generated-output, Git, database, data, or PR mutation. Record both Child identities, the actual Host and permissions, the exact base and head SHAs, findings, verdict, and before-and-after no-mutation evidence. `workspace-write` is not read-only. Admit an optional read-only Solver only when the Work Order permits.

When an observed STOP is evidenced as false, unsupported, or contradictory, or an actual unexpected hazardous event occurred, read `.agents/skills/postmortem/SKILL.md` at the next safe checkpoint for the Issue-scoped receipt and RCA threshold. Contain the STOP and escalate serious risk immediately; do not preload the Skill or invoke it for ordinary expected STOPs.


## Safety kernel

- The live task Issue and Founder-approved Work Order define permitted files, operations, owner, and environment. Skills define how to perform approved work. An open Issue, PR, parent task, prior approval, or instruction-source branch does not expand scope.
- Preserve tracked, untracked, ignored, and generated WIP. Do not overwrite, remove, move, stash, reset, clean, or repair work you do not own. Never read, hash, log, move, or modify `.env`.
- Keep the preserved D1 database and its WAL and SHM files closed and unchanged unless a distinct Founder-approved operation expressly names them. Do not access remote Cloudflare, production, migrations, or deployments without separate authority.
- Verify actual Host permissions and approval behavior. `auto_review` does not grant Full Access. Do not escalate, add adapters, enable hooks, install PStack, or change Host configuration.
- Do not add instruction files, CI, dependencies, plugins, hooks, loaders, routers, or other files outside the approved Work Order.
- Stop and preserve state on missing authority, checkout, ownership, Host permissions, provenance, WIP, data identity, scope, CI, or Reviewer independence.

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

The [model sheet](.agents/pstack-models.md) owns model and effort preferences. Record `NOT_OBSERVABLE` when Host evidence is unavailable. `package.json` owns scripts. CI and the active ruleset own checks and branch protection. The protected Loader and selected role Guide own ChatGPT Project bindings and workflow.

## Delivery

The Git Delivery Skill owns the pinned Git Flow executable and version. Follow it before each start or publish and pass its matching admission guard. Push normally to the verified upstream. Never force-push, finish against protected branches, bypass required checks, or merge or deploy as an agent.

Candidate review and final-PR-head review are separate stages. Apply candidate review only when the exact Founder-approved Work Order selects `PRE_PUBLISH_CANDIDATE_PILOT` or `MANDATORY_PRE_PUBLISH`; verify mode and `SOURCE`/`NON_SOURCE` scope from that authority, never from branch names, local settings, or receipt text. Keep `PR_FIRST_FINAL_HEAD` operative until a separately authorized Native Pilot and Founder activation. Candidate evidence never replaces independent final-head review, exact-H CI, or current-base integration.

Read GitHub back after each Issue, PR, ref, CI, or review change. Require App15368 `check=PASS` on the immutable final PR HEAD, then an independent review under the currently operative policy. The Founder alone merges protected branches. Follow the approved conditional checkout-release clause only after verified Founder merge.
