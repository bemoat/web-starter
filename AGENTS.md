<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Repository instructions

Before admission or the first checkout-directed Git observation, read the [Shared Safety Kernel](docs/engineering/executor-guide.md#shared-safety-kernel). Task authority comes from the Founder and is subject to protected repository policy and actual Host permissions.

## PStack-first routine work

Read the pinned [Shared development standards](https://github.com/bemoat/agent-harness/blob/7b8cd86c84127e215a03f9735d21bf8eea78c6bf/STANDARDS.md) through the authorized GitHub connection. Follow the [routine execution and activation rules](docs/specs/execution-lifecycle.md#pstack-first-routine-delivery) for new routine work after verified activation.

## Protected and legacy routes

Before activation, use the exact Founder-approved Work Order and the applicable protected route below. After activation, use these routes for work already authorized under them and when separately required for Recovery, checkout-only maintenance, or governance amendments.

- **Protected NORMAL.** Read the [bounded L1 Admission Kernel](docs/engineering/executor-guide.md#l1-admission-kernel). Before the first checkout-directed Git observation, also read [Admission](docs/engineering/executor/admission.md) and the [bounded Git observations](.agents/skills/git-delivery/SKILL.md#bounded-local-git-observations). Use the [lifecycle authority and compatibility rules](docs/specs/execution-lifecycle.md#authority-and-compatibility-boundary) when reconciling the Work Order.
- **HARNESS_RECOVERY.** Select only when a fresh, exact Founder-approved Work Order expressly selects it. Use the [Recovery contract](docs/specs/execution-lifecycle.md#harness-recovery) and the applicable [Recovery procedures](docs/engineering/executor/recovery.md). Use the [Git Delivery Skill](.agents/skills/git-delivery/SKILL.md) for Git observations and effects under that route.
- **Checkout-only maintenance.** For a separate, unused checkout-release grant, follow the [checkout-release procedure](docs/engineering/executor/checkout-release.md).
- **Founder governance amendment.** Use the [Founder-personal amendment provision](docs/specs/execution-lifecycle.md#founder-constitutional-governance-amendments) only when its trigger applies.

## Read guidance at its trigger

- On starting a separately approved native engineering task, capture UTC T0 and read the [Native Timing Checkpoint Guide](docs/engineering/native-timing.md) before Preflight, Stage A, or Child spawn.
- Before edits or local checks, read [Implementation](docs/engineering/executor/implementation.md), including its [test authoring](docs/engineering/executor/implementation.md#good-test-authoring-contract) and [platform skill triggers](docs/engineering/executor/implementation.md#platform-triggers) when applicable.
- Use [Review](docs/engineering/executor/review.md) for candidate and final-head review. Use [Delivery](docs/engineering/executor/delivery.md) with the applicable [Git Delivery Skill](.agents/skills/git-delivery/SKILL.md) sections for Git and PR delivery.
- For expressly adopting Work Orders, follow the [event-driven contract](docs/specs/execution-lifecycle.md#event-driven-execution-v1) for WAIT and Resume. Use [Recovery procedures](docs/engineering/executor/recovery.md) for STOP and reentry. Load [Postmortem](.agents/skills/postmortem/SKILL.md) at the safe checkpoint defined in Shared Safety.
- For a ChatGPT Dispatcher or Architect role, use the [protected Loader](prompts/mission-control/chatgpt-project-loader.md), this root, and only the selected role Guide at one immutable protected SHA.
