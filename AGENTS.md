<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Repository instructions

Founder explicitly approves rolling-main adoption of the [shared development standards](https://github.com/bemoat/agent-harness/blob/main/STANDARDS.md).

At the start of each task, use authorized GitHub access to resolve `bemoat/agent-harness` `main` once to its exact commit SHA. Read and verify `STANDARDS.md` and `model-routing.mjs` at that same SHA. Follow the central `harness-snapshot.mjs` snapshot resolver contract. Verify the resolver's provenance and scope before executing any fetched code.

Record the SHA in task or PR evidence and reuse that snapshot on reentry. If resolution or verification fails, stop affected work. Never fall back to stale rules or another repository or ref. Rolling-main requires no manual per-project repin.

Use native PStack and Codex within the Founder-approved
scope recorded on the owning Issue. Use native PStack for on-demand architecture
consultation.

## Checkout and data

Use one accountable writer per worktree. Verify the repository, effective fetch and
push origin, worktree, branch, HEAD, and locks before consequential
effects. Serialize shared Git effects and preserve unrelated tracked, untracked,
ignored, and generated work. Reconcile the last consequential operation before
any retry. Reconcile any proposed resumption of parked work with the Founder first.

Before checks, verify effective loaders, local bindings, disposable fixtures,
and owned output paths. Authorized local loaders may read only the regular,
non-symlink repository-root `.env`. Verify the effective dotenv path, disable
vault and Vite env-file loading, and keep credentials out of outputs. Preserve
the original D1 database and its WAL and SHM files. Follow
[local command effects](README.md#local-command-effects). Remote Cloudflare,
migrations, deployment, and production access require separate Founder approval.
Use the [Payload skill](.agents/skills/payload/SKILL.md) and
[Wrangler skill](.agents/skills/wrangler/SKILL.md) when working on those platforms.

## Local verification before publication

Use the local gate described in [README](README.md#local-gate-before-publication). After committing the clean candidate, run `pnpm install --frozen-lockfile`, `pnpm run hook:install` and `pnpm run check:prepush` in the feature worktree. The gate verifies the live `origin/dev` base and runs the CI checks and Worker build in disposable storage. Record the nonsecret receipt evidence for the exact HEAD and base. Refresh it after changes or expiry. Push only the matching feature branch. Do not bypass the hook or use a failed receipt. macOS checks do not establish Linux CI parity.

## Review and delivery

Use native PStack's Test Behavior, Not Implementation skill for test changes.
Before independent candidate review, pass project lint and typecheck for code
and test changes, and run the relevant isolated checks.
Derive the check inventory from [CI](.github/workflows/ci.yml) and
[package scripts](package.json). Bind the results to the reviewed content and
material inputs. A focused test pass alone does not establish CI parity.

For new Founder-approved work, use a standard feature branch from current
`origin/dev`, native Git, and a draft GitHub pull request to `dev`. Publish only
after independent candidate review. Before merge, require a distinct, read-only
reviewer to inspect the complete PR head. Verify required CI from the trusted
issuer on that head and integration with the current protected base. Refresh
affected evidence when the head, base, or material inputs change.

The Founder alone merges protected branches. Verify the recorded merger, landed
content, actual merge revision, and applicable CI on that revision. Preserve
historical approvals and STOP records.

Stop unsafe work and contain active risk. Escalate serious incidents to the
Founder immediately. Keep observed facts separate from suspected causes.
Record nonsecret evidence on the owning Issue only with authority, and read
back any published receipt.
