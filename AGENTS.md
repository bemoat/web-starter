<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Repository instructions

Read the [shared development standards](https://github.com/bemoat/agent-harness/blob/7b8cd86c84127e215a03f9735d21bf8eea78c6bf/STANDARDS.md)
at the pinned revision. Use native PStack and Codex within the Founder-approved
scope recorded on the owning Issue. Use native PStack for on-demand architecture
consultation.

## Checkout and data

Use one accountable writer per worktree. Verify the repository, effective fetch and
push origin, worktree, branch, HEAD, custody, and locks before consequential
effects. Serialize shared Git effects and preserve unrelated tracked, untracked,
ignored, and generated work. Reconcile the last consequential operation before
any retry. Follow the [Git delivery skill](.agents/skills/git-delivery/SKILL.md)
for operations that require the retained Probe, Guard, Runner, or Git Flow route.
Reconcile any proposed resumption of parked work with the Founder first.

Before checks, verify effective loaders, local bindings, disposable fixtures,
and owned output paths. Authorized local loaders may read only the regular,
non-symlink repository-root `.env`. Verify the effective dotenv path, disable
vault and Vite env-file loading, and keep credentials out of outputs. Preserve
the original D1 database and its WAL and SHM files. Follow the
[Cloudflare safety skill](.agents/skills/cloudflare-safety/SKILL.md) and
[local command effects](README.md#local-command-effects). Remote Cloudflare,
migrations, deployment, and production access require separate Founder approval.
Use the [Payload skill](.agents/skills/payload/SKILL.md) and
[Wrangler skill](.agents/skills/wrangler/SKILL.md) when working on those platforms.

## Review and delivery

Use native PStack's Test Behavior, Not Implementation skill for test changes.
Before independent candidate review, pass project lint and typecheck for code
and test changes, the applicable Cloudflare guard, and relevant isolated checks.
Derive the check inventory from [CI](.github/workflows/ci.yml) and
[package scripts](package.json). Bind the results to the reviewed content and
material inputs. A focused test pass alone does not establish CI parity.

Publish only an independently reviewed candidate through the authorized topic
and draft PR route. Feature work targets `dev`. Before merge, require a distinct,
read-only reviewer to inspect the complete exact PR head. Verify required CI from
the trusted issuer on that head and integration with the current protected base.
Refresh affected evidence when the head, base, or material inputs change.

The Founder alone merges protected branches. Verify the recorded merger, landed
content, actual merge revision, and applicable CI on that revision. Preserve
historical approvals and STOP records.

Stop unsafe work and contain active risk. Escalate serious incidents to the
Founder immediately. Keep observed facts separate from suspected causes.
Record nonsecret evidence on the owning Issue only with authority, and read
back any published receipt.
