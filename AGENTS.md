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
any retry. Reconcile any proposed resumption of parked work with the Founder first.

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

## Native Git transition

This amendment takes effect on `dev` after the Founder merges it through a
protected PR and records the actual merge SHA and successful required CI on
that SHA in the owning Issue. Until then, the existing delivery policy applies.
The Founder personally delivers this documentation-only amendment through the
[constitutional amendment route](https://github.com/bemoat/web-starter/blob/6b60d8e26236d4adde5038759b26a0c676a65c94/docs/specs/execution-lifecycle.md#founder-constitutional-governance-amendments)
using an existing permitted human operator route. This provision grants no
agent permission to deliver the amendment.

After activation, this document supersedes the legacy Git delivery skill,
canonical URL Registry, Probe, admission Guard, Runner, pinned Git Flow, formal
custody handoffs, and Work Orders for new work based on the activated policy.
The owning Issue still records the Founder's approved scope. Historical grants
and STOP records retain their original meaning and confer no new authority.

The separate cleanup PR may remove the retired implementation and repository
hook through the native workflow after activation. The installed hook and all
Host restrictions remain binding while producing and publishing that PR. If the
hook blocks a required agent operation, the Founder may personally deliver the
independently reviewed cleanup through the same permitted human operator route
and normal protected PR process. An agent must stop at a denied operation.
Removing the hook in the cleanup candidate does not lift the active restriction.
No rule or check is disabled to deliver either PR.

## Review and delivery

Use native PStack's Test Behavior, Not Implementation skill for test changes.
Before independent candidate review, pass project lint and typecheck for code
and test changes, the applicable Cloudflare guard, and relevant isolated checks.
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
