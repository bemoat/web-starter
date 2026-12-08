# Web Starter

A minimal, full-stack web starter for building content-driven websites with Next.js, Payload CMS, and Cloudflare Workers. Deploy a starter to your own Cloudflare account, then develop your product locally with authentication, media storage, and editable homepage metadata.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bemoat/web-starter)

> **Before you deploy:** Confirm that the Worker, D1 database, and R2 bucket belong to your project. The checked-in resource identifiers belong to Web Starter. The first deployment through the button has not been verified end to end.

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
- Wrangler local bindings for D1 and R2, and [repository instructions](AGENTS.md) for AI-assisted development with native Codex and PStack.

This is a starter, not a finished website. Product collections, public content, localization, and route-specific SEO can be added as needed.

## Quick start: deploy first

1. Click **Deploy to Cloudflare** and connect your GitHub and Cloudflare accounts.
2. Choose a new product repository and Worker name. Configure dedicated D1 and R2 resources for the new project; confirm that the bindings point to those resources, not the starter's existing resources.
3. Set `PAYLOAD_SECRET` and configure Workers Builds as described in [Cloudflare deployment](#cloudflare-deployment).
4. Deploy the starter through Workers Builds. Verify the first deployment, database migrations, and frontend and Admin access before proceeding.
5. Clone the newly created product repository, not the original Web Starter repository.

Cloudflare's [Deploy to Cloudflare buttons](https://developers.cloudflare.com/workers/platform/deploy-buttons/) support repository creation, resource provisioning, and Workers Builds configuration. A Cloudflare plan that supports the resulting Worker bundle may be required.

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

Wrangler simulates D1 and R2 locally for `pnpm dev` and `pnpm preview`. Neither command requires Cloudflare credentials. Payload can update the local D1 schema during development. Use disposable local state when testing changes. Upgrading from the old named `dev` configuration selects a new local database and bucket. The old state stays on disk.

Keep local credentials, databases, and generated build artifacts out of version control.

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
| `pnpm run check` | Run lint, typecheck, and integration tests. |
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
| `pnpm run check` | Runs lint, typecheck, and integration tests using persisted local D1 state. |
| `pnpm run test:int -- tests/int/<spec>.int.spec.ts` | Configures `.wrangler-test/state/v3`; verify the selected fixture. |
| `pnpm run test:e2e -- tests/e2e/<spec>.spec.ts` | Loads `dotenv/config`, starts a local server, uses `.wrangler-test/e2e`, can update local schema and generated types, and writes test data and reports. |
| `pnpm run test` | Combines integration and browser test effects. |
| `pnpm run dev` | Can generate Payload types and update the local D1 schema. |
| `pnpm run devsafe` | Deletes `.next` and `.open-next`, then starts development. |
| `pnpm run build` | Writes build output and uses `.wrangler-build/state/<pid>`. |
| `pnpm run preview` | Writes OpenNext build output and starts a local Worker preview; verify local state and bindings. |
| `pnpm run generate:types` | Rewrites `cloudflare-env.d.ts` and `src/payload-types.ts`. |

## Cloudflare deployment

1. In a derived project, set the Worker name, D1 database name and ID, and R2 bucket name in `wrangler.jsonc` to resources you own. Keep `remote: true` on the D1 binding so Payload can apply migrations to that database during deployment.
2. Set `PAYLOAD_SECRET` as a Worker runtime secret. It is separate from the Workers Builds environment.
3. Connect the repository in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/). Select your production branch, leave the Build command blank, and set the Deploy command to `pnpm run deploy`. Disable preview builds unless you configure them separately with isolated resources.
4. For a schema change, run `pnpm payload migrate:create` and commit the generated migration before deploying.

`pnpm run deploy` builds the Worker with OpenNext before it changes D1. It then runs Payload's pending migrations against the top-level D1 binding and publishes with OpenNext only if migration succeeds. The build credentials must have access to that D1 database and permission to deploy the Worker.

D1 migrations and Worker deployment are separate operations. Every migration must leave the previously deployed Worker able to read and write D1, even if publishing the new Worker fails. For a breaking schema change, add the new schema first and deploy code that no longer uses the old schema. Remove the old schema in a later release, after you no longer need to roll back to a Worker that uses it. Rolling back a Worker does not roll back D1.

Image cropping and focal-point editing are disabled in the starter's Media collection because the current Worker setup does not support Sharp-based image processing.

## Contributing

Read [AGENTS.md](AGENTS.md) before making changes. This repository uses native Codex and PStack for AI-assisted engineering, with project-owned checks and independent review. Use a standard feature branch and open a draft PR to `dev`. Require independent review and the GitHub Actions `check` from App 15368 before the Founder merges. Keep unrelated changes out of your PR and include behavior-based verification.

## Credits

Built from the [Payload Cloudflare D1 template](https://github.com/payloadcms/payload/tree/main/templates/with-cloudflare-d1), with additional local development, SEO, and safety tooling.
