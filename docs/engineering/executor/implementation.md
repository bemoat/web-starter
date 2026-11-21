<!-- BEGIN:executor-guide:L2:implementation -->
## Implementation

Read before Writer edits, scoped corrections, or any local command, test, build, or Typegen operation. The exact Work Order is the boundary for Source paths, checks, effects, and output. The same admitted Writer makes only in-scope corrections. A needed fifteenth path, unapproved output, changed effect, or unsafe result is STOP for exact Founder reconciliation.

Before a command, read the exact `package.json` script and referenced configuration. Identify every output, fixture, and data boundary. A command name, local binding, or read-only-looking option does not prove safe effects. Run a focused check only when the current Work Order authorizes all its effects. Never run broad suites by default.

| Command | Effects to account for |
| --- | --- |
| `pnpm run lint` | Runs ESLint across the repository. |
| `pnpm run typecheck` | Runs TypeScript with `--noEmit`; inspect TypeScript configuration for incremental outputs. |
| `pnpm run check` | Runs the Cloudflare guard, lint, typecheck, and every integration test. Integration tests use persisted local D1 state. |
| `pnpm run test:int -- tests/int/<spec>.int.spec.ts` | Writes through `.wrangler-test/state/v3`. Confirm the exact local fixture before running. |
| `pnpm run test:e2e -- tests/e2e/<spec>.spec.ts` | Loads `dotenv/config` through Playwright, starts `pnpm dev`, uses `.wrangler-test/e2e`, can push Payload schema and generated types, changes test data, and writes Playwright reports and results. |
| `pnpm run test` | Runs integration and E2E suites and combines database, server, secret-file, generated-file, and report effects. |
| `pnpm run dev` | Starts Next.js. Payload development can generate types and push schema changes to the bound D1 database. |
| `pnpm run devsafe` | Deletes `.next` and `.open-next`, then starts Next.js. |
| `pnpm run build` | Runs `next build`, writes build output, and uses `.wrangler-build/state/<pid>`. |
| `pnpm run generate:types` | Rewrites `cloudflare-env.d.ts` and `src/payload-types.ts`. |

The scripts select separate local persistence paths. Verify bindings, fixture identity, and collision risk before any writing command. Keep the original D1 and WAL/SHM closed and unchanged. Vitest setup and Playwright may load the exact repository-root `.env` via `dotenv/config` for authorized local development. A read alone is not STOP; never disclose values or alter the file. Other `.env*` variants and production credentials are excluded. Never run commands that modify protected files, original databases, or unowned outputs.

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

Before handing off for review, derive the required check inventory from [the CI workflow](../../../.github/workflows/ci.yml) and expand its calls using [the project scripts](../../../package.json) at the revision under review. Include separate workflow commands and their artifact assertions. Record CI setup, the pinned toolchain and frozen dependency inputs, and each check's effective configuration and data or fixture inputs. For project TypeScript, account for the Next.js declarations and generated types the project config actually includes. Bind the inventory and runs to the exact HEAD and reviewed tree or patch fingerprint, including uncommitted edits when applicable.

For each check, provide the command as run, the effective config, input, and Host identity, actual coverage, exit status, and material outputs or artifact checks. Document any equivalence claimed for a locally scoped invocation. Run a check only within the Work Order's authorized effect and fixture boundaries. Mark omitted or unverifiable checks `NOT_VERIFIED` and record the reason. The inventory grants no execution authority for broader test suites, D1, or a Worker build. STOP before dispatch on any unsafe or unauthorized effect.

Report a passing focused run as `FOCUSED_TEST_PASS`. Claim `LOCAL_CI_PARITY_PASS` only when verified, authorized evidence covers every required CI check for the reviewed revision and material inputs. A focused Vitest pass with missing TypeScript proof leaves `LOCAL_CI_PARITY_NOT_VERIFIED`. Synthetic contract fixtures establish the evidence rule. Actual local parity and Native behavior each require their own observed evidence.

### Platform triggers

L3 Skills and framework guides load only on a real task trigger. Load an existing guide only when the task reaches its trigger.

- **Cloudflare, D1, or R2:** read the [Cloudflare Safety Skill](../../../.agents/skills/cloudflare-safety/SKILL.md) before local bindings or data. No credentials, remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority. A Wrangler binding does not prove a database is disposable.
- **Payload schema, API, hooks, or type generation:** read the [Payload Skill](../../../.agents/skills/payload/SKILL.md) and relevant reference before changing them.
- **Wrangler command or configuration:** read the [Wrangler Skill](../../../.agents/skills/wrangler/SKILL.md) and installed-version source guide before acting.
- **Next.js code:** read the matching guide under `node_modules/next/dist/docs/` before editing and heed deprecation notices.
- **Production target:** read the relevant platform Skill and obtain separate bounded authority before any operation.
- **ChatGPT Dispatcher or Architect role:** use the protected shared Loader, root instructions, and only the selected role Guide at one immutable instruction SHA. That Guide owns the role workflow and user-led Issue discovery. Keep receipts and handoffs in GitHub. The Executor Guide does not replace that bootstrap or grant authority.
<!-- END:executor-guide:L2:implementation -->
