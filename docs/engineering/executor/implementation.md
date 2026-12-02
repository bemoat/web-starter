<!-- BEGIN:executor-guide:L2:implementation -->
## Implementation

Read before Writer edits or local commands. Keep Source, checks and outputs within the exact Work Order. Only the admitted Writer makes in-scope corrections. Stop before an operation that needs an unapproved path or effect.

Before any command, verify the exact script, configuration, fixtures, outputs and safety of all effects within the Work Order. Confirm output ownership and collision risk before writing. Never run broad suites by default. The commands and effects below describe Web Starter; other consumers inventory their own exact scripts and Q0 effects.

| Command | Effects to account for |
| --- | --- |
| `pnpm run lint` | Runs ESLint across the repository. |
| `pnpm run typecheck` | Runs TypeScript with `--noEmit`; inspect TypeScript configuration for incremental outputs. |
| `pnpm run check` | Runs the Cloudflare guard, lint, typecheck, and every integration test. Integration tests use persisted local D1 state. |
| `pnpm run test:int -- tests/int/<spec>.int.spec.ts` | Configures `.wrangler-test/state/v3`. Determine whether selected tests reach it and verify any applicable fixture. |
| `pnpm run test:e2e -- tests/e2e/<spec>.spec.ts` | Loads `dotenv/config` through Playwright, starts `pnpm dev`, uses `.wrangler-test/e2e`, can push Payload schema and generated types, changes test data, and writes Playwright reports and results. |
| `pnpm run test` | Runs integration and E2E suites and combines database, server, secret-file, generated-file, and report effects. |
| `pnpm run dev` | Starts Next.js. Payload development can generate types and push schema changes to the bound D1 database. |
| `pnpm run devsafe` | Deletes `.next` and `.open-next`, then starts Next.js. |
| `pnpm run build` | Runs `next build`, writes build output, and uses `.wrangler-build/state/<pid>`. |
| `pnpm run generate:types` | Rewrites `cloudflare-env.d.ts` and `src/payload-types.ts`. |

### Q0 before tests

Immediately before each authorized test, verify the exact selection, transitive setup and loaders, effective bindings, relevant disposable fixtures, temporary files, caches, outputs, ownership and collision risks. Verify isolation from protected data, remote services and unowned WIP. Reuse evidence while the command, inputs, Host and custody remain current.

Check test-only effects at Q0. Verify any fact needed earlier for Source or Git safety at that earlier boundary. Required authorized tests must still pass before candidate review and delivery.

Keep the original D1 and WAL/SHM closed and unchanged. Vitest setup and Playwright may load the exact repository-root `.env` via `dotenv/config` for authorized local development. Preserve the file and keep its values private. Other `.env*` variants and production credentials remain protected.

Before a loader reads an environment file, verify every effective input is the canonical repository-root `.env` and is a regular non-symlink file. Control `DOTENV_CONFIG_PATH` and `dotenv_config_path` arguments so they cannot redirect the input. Clear `DOTENV_KEY`, `DOTENV_CONFIG_DOTENV_KEY`, and `dotenv_config_DOTENV_KEY` to disable dotenv vault mode. Disable Vite env-file loading (`envFile: false`) to prevent reads of `.env*` variants. The Git Guard's metadata check does not verify a loader's effective input. STOP before loading if the path, file type, or vault mode is unverified.

### Good Test Authoring Contract

Apply to added, changed, rewritten, consolidated, or retired tests. GT-01–05 define oracles; owners choose runners, checklists, and hooks.

- **GT-01 Behavior First:** Assert caller-visible behavior or an invariant when no public contract exists. State the oracle measure. Avoid prose snapshots, internals, and unused generated constants.
- **GT-02 Meaningful Cases:** Name contract, plausible fault, outcome, and independent oracle. Reject self-validating values and checks missing realistic faults.
- **GT-03 Negative Cases:** For material failures, use realistic malformed or unsafe input or a behavioral mutant; predict the assertion mismatch. Exceptions or harness failures do not count. Match coverage to risk.
- **GT-04 Refactor Safety:** Contract-preserving changes to prose, formatting, helpers, or internals stay green. Assert exact bytes only for consumed external machine interfaces.
- **GT-05 No Redundancy:** Each test adds fault detection, safety, or independent coverage. Consolidation maps old to new oracles and preserves verified safety cases.

Before test edits, read this contract and verified pinned local [Test Behavior, Not Implementation](../../../plugins/pstack/skills/principle-test-behavior-not-implementation/SKILL.md). Record Writer Child, skill path/blob, Host, and load time. Follow [Prove It Works](../../../plugins/pstack/skills/principle-prove-it-works/SKILL.md) before reporting checks; follow [Subtract Before You Add](../../../plugins/pstack/skills/principle-subtract-before-you-add/SKILL.md) for consolidation. Load other leaves on trigger. TDD requires Work Order selection or a safe genuine bug regression. PStack defines HOW under existing activation.

### Local CI-parity evidence

For code, test, or harness-script changes under new NORMAL and adopting or non-adopting Recovery Work Orders, the Writer must run project lint, project typecheck, applicable safety guard, and relevant tests successfully before candidate commit and review or Recovery frozen review and stage. Derive the commands and inputs from [CI](../../../.github/workflows/ci.yml), [project scripts](../../../package.json), and the exact Work Order. Select affected tests from actual dependencies, including tests that consume changed documentation or policy. An omission requires a recorded, justified genuinely non-applicable case; missing authority or unsafe effects block the affected operation. Apply Q0 and preserve approved scope and data isolation.

Before review, independently derive the required check inventory from CI and project scripts, including CI setup, pinned toolchain, frozen dependencies, each check's effective configuration, inputs and fixture effects, and separate workflow commands and artifact assertions. Account for the Next.js declarations and generated types included by the project configuration. Record actual commands, Host, coverage, exits, material outputs and any claimed equivalence. Bind the inventory and runs to the exact HEAD and reviewed tree or patch fingerprint, including material inputs. Changed content or inputs invalidate affected evidence. The inventory grants no additional authority. STOP before dispatch on any unsafe or unauthorized effect.

Report a passing focused run as `FOCUSED_TEST_PASS`. A focused Vitest pass with missing TypeScript proof leaves `LOCAL_CI_PARITY_NOT_VERIFIED`. Record each omitted or unverifiable CI check as `NOT_VERIFIED` and why. `LOCAL_CI_PARITY_PASS` requires verified, authorized passing evidence for every required CI check; omitted or unverifiable checks leave `LOCAL_CI_PARITY_NOT_VERIFIED`. Exact final-HEAD CI remains required. Native behavior requires its own observed evidence.

### Platform triggers

L3 Skills and framework guides load only on a real task trigger. Load an existing guide only when the task reaches its trigger.

- **Cloudflare, D1, or R2:** read the [Cloudflare Safety Skill](../../../.agents/skills/cloudflare-safety/SKILL.md) before local bindings or data. No credentials, remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority. A Wrangler binding does not prove a database is disposable.
- **Payload schema, API, hooks, or type generation:** read the [Payload Skill](../../../.agents/skills/payload/SKILL.md) and relevant reference before changing them.
- **Wrangler command or configuration:** read the [Wrangler Skill](../../../.agents/skills/wrangler/SKILL.md) and installed-version source guide before acting.
- **Next.js code:** read the matching guide under `node_modules/next/dist/docs/` before editing and heed deprecation notices.
- **Production target:** read the relevant platform Skill and obtain separate bounded authority before any operation.
- **ChatGPT Dispatcher or Architect role:** use the protected shared Loader, root instructions, and only the selected role Guide at one immutable instruction SHA. That Guide owns the role workflow and user-led Issue discovery. Keep receipts and handoffs in GitHub. The Executor Guide does not replace that bootstrap or grant authority.
<!-- END:executor-guide:L2:implementation -->
