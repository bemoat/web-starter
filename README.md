# Web Starter

A minimal, full-stack web starter for building content-driven websites with Next.js, Payload CMS, and Cloudflare Workers. Deploy a starter to your own Cloudflare account, then develop your product locally with authentication, media storage, and editable homepage metadata.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bemoat/web-starter)

> **Deployment readiness:** The deploy-first workflow is the intended entry point. The current deployment guard and inherited resource configuration must be made compatible with the initial deployment before the button can be advertised as verified. Do not bypass safety checks or deploy against another project’s resources.

## Tech stack

| Layer | Technology |
| --- | --- |
| Application | Next.js 16 (App Router), React 19, TypeScript |
| CMS | Payload 3 |
| Runtime | Cloudflare Workers, OpenNext |
| Database | Cloudflare D1 (SQLite) |
| Media | Cloudflare R2 |
| Tooling | pnpm, Wrangler, ESLint, Vitest, Playwright |

Exact dependency versions are pinned in [package.json](package.json) and [pnpm-lock.yaml](pnpm-lock.yaml).

## What's included

- Payload Admin with user authentication and media uploads.
- D1 database migrations and R2-backed media storage.
- SEO Settings global for editing the homepage title and meta description without changing application code.
- SEO helpers for route metadata, canonical URLs, indexing controls, robots.txt, sitemap.xml, social metadata, and structured data.
- Local development, isolated integration and browser tests, and GitHub Actions CI with an OpenNext Worker build.
- Cloudflare environment isolation checks and [repository instructions](AGENTS.md) for AI-assisted development with native Codex and PStack.

This is a starter, not a finished website. Product collections, public content, localization, and route-specific SEO can be added as needed.

## Quick start: deploy first

1. Click **Deploy to Cloudflare** and connect your GitHub and Cloudflare accounts.
2. Choose a new product repository and Worker name. Configure dedicated D1 and R2 resources for the new project; confirm that the bindings point to those resources, not the starter's existing resources.
3. Set `PAYLOAD_SECRET` to a securely generated random value and configure the build and deploy commands for the verified bootstrap workflow.
4. Deploy the starter through Workers Builds. Verify the first deployment, database migrations, and frontend and Admin access before proceeding.
5. Clone the newly created product repository, not the original Web Starter repository.

Cloudflare's [Deploy to Cloudflare buttons](https://developers.cloudflare.com/workers/platform/deploy-buttons/) support repository creation, resource provisioning, and Workers Builds configuration. The starter's specific deployment path must pass an end-to-end bootstrap check before use. A Cloudflare plan that supports the resulting Worker bundle may be required.

## Local development after deployment

Use Node.js 24.22.1 (see [.node-version](.node-version)) and pnpm 10.34.5. In a fresh checkout of your new product repository, run:

```sh
pnpm install --frozen-lockfile
```

Create a regular, untracked `.env` file from [.env.example](.env.example) and set `PAYLOAD_SECRET` to a securely generated local value. Keep it private and do not overwrite an existing environment file.

```sh
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) for the frontend and [http://localhost:3000/admin](http://localhost:3000/admin) for Payload Admin. Create the first local admin account when prompted.

Local development uses the `dev` environment with remote bindings disabled. Payload can update the local D1 schema during development; use disposable local state when testing changes. Cloudflare account authentication is not needed for the intended local-only workflow.

Before working on the new project, reconcile repository-specific Git controls and project instructions with its actual repository identity. Keep local credentials, databases, and generated build artifacts out of version control.

## SEO and public indexing

In Payload Admin, open **SEO Settings** to edit the homepage's **Site title** and **Meta description**. Each nonblank value overrides its corresponding document metadata field. Blank values or an unavailable settings read fall back to the existing defaults.

The starter intentionally keeps the homepage non-indexable. Public indexing requires all of the following: `SEO_INDEXING_ENABLED=true`, a valid HTTPS origin in `SITE_URL`, and a route explicitly marked `publicReady` in its metadata configuration.

Configure site identity with `SITE_NAME`, `SITE_DESCRIPTION`, and optionally `SITE_LANGUAGE`, `SITE_LOCALE`, and `SITE_SOCIAL_IMAGE_URL`. Use the helpers in [src/lib/seo.ts](src/lib/seo.ts) when adding public routes. The CMS fields do not change indexing policy, canonical URLs, social metadata, or structured data.

The starter's sitemap is empty until public routes are deliberately added. Robots directives are crawler guidance, not access control.

## Development commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run the local Next.js development server. |
| `pnpm run lint` | Check ESLint rules. |
| `pnpm run typecheck` | Check TypeScript types. |
| `pnpm run check` | Run the Cloudflare guard, lint, typecheck, and integration tests. |
| `pnpm run test:int` | Run Vitest integration tests. |
| `pnpm run test:e2e` | Run Playwright browser tests. Install Chromium first with `pnpm exec playwright install chromium`. |
| `pnpm run test` | Run integration and browser tests. |
| `pnpm run build` | Build Next.js with local bindings. |
| `pnpm run preview` | Build and preview the OpenNext Worker locally. |
| `pnpm run generate:types` | Regenerate Cloudflare and Payload types. |

CI runs `pnpm run check` and a native OpenNext Worker build. See [CI workflow](.github/workflows/ci.yml). Browser tests are a separate local check and are not part of the current required CI job.

### Local command effects

Use task-owned local fixtures and output paths. Verify environment loaders and effective bindings before executing commands.

| Command | Effects to account for |
| --- | --- |
| `pnpm run lint` | Runs ESLint across the repository. |
| `pnpm run typecheck` | Runs TypeScript with `--noEmit`; inspect incremental output configuration. |
| `pnpm run check` | Runs the Cloudflare guard, lint, typecheck, and integration tests using persisted local D1 state. |
| `pnpm run test:int -- tests/int/<spec>.int.spec.ts` | Configures `.wrangler-test/state/v3`; verify the selected fixture. |
| `pnpm run test:e2e -- tests/e2e/<spec>.spec.ts` | Loads `dotenv/config`, starts a local server, uses `.wrangler-test/e2e`, can update local schema and generated types, and writes test data and reports. |
| `pnpm run test` | Combines integration and browser test effects. |
| `pnpm run dev` | Can generate Payload types and update the local D1 schema. |
| `pnpm run devsafe` | Deletes `.next` and `.open-next`, then starts development. |
| `pnpm run build` | Writes build output and uses `.wrangler-build/state/<pid>`. |
| `pnpm run preview` | Writes OpenNext build output and starts a local Worker preview; verify local state and bindings. |
| `pnpm run generate:types` | Rewrites `cloudflare-env.d.ts` and `src/payload-types.ts`. |

## Cloudflare deployment

The checked-in configuration includes project-specific resource targets. Do not deploy an unmodified clone. Provision your own Worker, D1 databases, and R2 buckets, configure the runtime `PAYLOAD_SECRET` securely, and verify the intended account, environment, and resource ownership.

The current deployment scripts are guarded for explicitly configured nonproduction operations. The default top-level initial deployment is not yet supported by those scripts. Before using the deploy button, establish an explicitly authorized bootstrap path that targets only newly provisioned resources and applies the Payload migrations before the first release. Remote development deployment remains blocked until a separate `dev` D1 database is provisioned. Production uses top-level configuration, not `CLOUDFLARE_ENV=production`. Keep production, nonproduction, and preview resources separate; do not bypass the guard to deploy. Review automatic deployment settings before connecting existing product branches.

Review the [Cloudflare safety skill](.agents/skills/cloudflare-safety/SKILL.md), [Payload documentation](https://payloadcms.com/docs), [OpenNext Cloudflare documentation](https://opennext.js.org/cloudflare), and [Cloudflare Workers documentation](https://developers.cloudflare.com/workers/) before configuring remote resources. Check current Worker bundle limits and plan requirements for your application.

Image cropping and focal-point editing are disabled in the starter's Media collection because the current Worker setup does not support Sharp-based image processing.

## Contributing

Read [AGENTS.md](AGENTS.md) before making changes. This repository uses native Codex and PStack for AI-assisted engineering, with project-owned checks and independent review. Feature PRs target `dev`; protected merges are reserved for the repository owner. Keep unrelated changes out of your PR and include behavior-based verification.

## Credits

Built from the [Payload Cloudflare D1 template](https://github.com/payloadcms/payload/tree/main/templates/with-cloudflare-d1), with additional local development, SEO, and safety tooling.
