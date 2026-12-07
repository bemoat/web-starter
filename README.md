# Payload Cloudflare Template

## Development workflow

Web Starter uses the [shared standards and repository routes](AGENTS.md). After verified activation, PStack and Native Codex run [routine engineering](docs/specs/execution-lifecycle.md#pstack-first-routine-delivery) within one Founder-approved objective and scope. ChatGPT Architect remains available for consultation through [ChatGPT onboarding](docs/mission-control/chatgpt-onboarding.md).

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bemoat/web-starter-v2)

**This can only be deployed on Paid Workers right now due to size limits.** This template comes configured with the bare minimum to get started on anything you need.

## Quick start

This template can be deployed directly to Cloudflare Workers by clicking the button to take you to the setup screen.

From there you can connect your code to a git provider such Github or Gitlab, name your Workers, D1 Database and R2 Bucket as well as attach any additional environment variables or services you need.

## Quick Start - local setup

To spin up this template locally, follow these steps:

### Clone

After you click the `Deploy` button above, you'll want to have standalone copy of this repo on your machine. Cloudflare will connect your app to a git provider such as Github and you can access your code from there.

### Local Development

### SEO and public indexing

The frontend stays `noindex, nofollow` unless you set `SEO_INDEXING_ENABLED=true` and provide a valid HTTPS origin in `SITE_URL`. Set `SITE_NAME`, `SITE_DESCRIPTION`, and optionally `SITE_LOCALE` and `SITE_LANGUAGE` for the site's real identity. `SITE_SOCIAL_IMAGE_URL` is optional and must point to a real image.

Add metadata for a route with `createRouteMetadata` in that route's `generateMetadata` function. Pass its canonical path and mark it public only after the route contains public content. The current Payload homepage is blank and depends on authentication, so it remains noindex and the sitemap stays empty. Robots rules help crawlers discover public routes; they do not protect private content. Add real page content and route-specific metadata before enabling indexing for a customer site. Dynamic CMS and AI-specific integrations are deferred until customer content and route visibility are defined.

### Protected dev delivery

Web Starter feature work targets protected `dev`. Reconcile its live required checks and trusted issuers under the [CI evidence contract](docs/specs/execution-lifecycle.md#required-ci-evidence). The current protection requires `check` from GitHub App 15368. The Founder alone merges protected branches. For the cutover and exact legacy work that uses Git Flow, apply the [protected Git Delivery Skill](.agents/skills/git-delivery/SKILL.md).

### Local command effects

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


## How it works

Out of the box, using [`Wrangler`](https://developers.cloudflare.com/workers/wrangler/) will automatically create local bindings for you to connect to the remote services and it can even create a local mock of the services you're using with Cloudflare.

We've pre-configured Payload for you with the following:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/3.x/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection.

### Image Storage (R2)

Images will be served from an R2 bucket which you can then further configure to use a CDN to serve for your frontend directly.

### D1 Database

The Worker will have direct access to a D1 SQLite database which Wrangler can connect locally to, just note that you won't have a connection string as you would typically with other providers.

You can enable read replicas by adding `readReplicas: 'first-primary'` in the DB adapter and then enabling it on your D1 Cloudflare dashboard. Read more about this feature on [our docs](https://payloadcms.com/docs/database/sqlite#d1-read-replicas).

## Working with Cloudflare

Firstly, after installing dependencies locally you need to authenticate with Wrangler by running:

```bash
pnpm wrangler login
```

This will take you to Cloudflare to login and then you can use the Wrangler CLI locally for anything, use `pnpm wrangler help` to see all available options.

Wrangler is pretty smart so it will automatically bind your services for local development just by running `pnpm dev`.

## Deployments

When you're ready to deploy, first make sure you have created your migrations:

```bash
pnpm payload migrate:create
```

Then run the following command:

```bash
pnpm run deploy
```

This will spin up Wrangler in `production` mode, run any created migrations, build the app and then deploy the bundle up to Cloudflare.

That's it! You can if you wish move these steps into your CI pipeline as well.

## Enabling logs

By default logs are not enabled for your API, we've made this decision because it does run against your quota so we've left it opt-in. But you can easily enable logs in one click in the Cloudflare panel, [see docs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/#enable-workers-logs).

### Logger Configuration

This template includes a custom console-based logger compatible with Cloudflare Workers. Payload's default logger uses `pino-pretty`, which relies on Node.js APIs not available in Workers and would cause `fs.write is not implemented` errors.

The custom logger in `payload.config.ts`:

- Routes logs through `console.*` methods which Workers handles correctly
- Outputs JSON-formatted logs for Cloudflare observability
- Only active in production (development uses the default `pino-pretty` for better DX)

You can control the log level via the `PAYLOAD_LOG_LEVEL` environment variable (e.g., `debug`, `info`, `warn`, `error`).

### Diagnostic Channel Errors

If you see "Failed to publish diagnostic channel message" errors in your observability logs, these typically come from the `undici` HTTP client library. The template includes `skipSafeFetch: true` in the Media collection to use native fetch instead of undici for file uploads, which helps reduce these errors.

Cloudflare Workers runs in an [isolated environment that cannot access private IP ranges](https://developers.cloudflare.com/workers-vpc/examples/route-across-private-services/) by default, providing built-in SSRF protection. This makes `skipSafeFetch` safe to use.

## Known issues

### Image resizing

Workers do not support `sharp`, so image resizing features are not available. The Media collection has `crop` and `focalPoint` disabled for this reason, and options like `imageSizes` will not work.

### GraphQL

We are currently waiting on some issues with GraphQL to be [fixed upstream in Workers](https://github.com/cloudflare/workerd/issues/5175) so full support for GraphQL is not currently guaranteed when deployed.

### Worker size limits

We currently recommend deploying this template to the Paid Workers plan due to bundle [size limits](https://developers.cloudflare.com/workers/platform/limits/#worker-size) of 3mb. We're actively trying to reduce our bundle footprint over time to better meet this metric.

This also applies to your own code, in the case of importing a lot of libraries you may find yourself limited by the bundle.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).

### Web Starter checkout release preauthorization

The following is the existing Web Starter `feature/* -> dev` preauthorization wording. It is retained for compatibility with exact legacy grants; it does not create a new grant.

A GitHub PR readback confirming the Founder merge marks `PR_MERGED`; it does **not** imply that the local checkout was released. For a merged `feature/* -> dev` PR, complete the local release as part of the normal after-finish handoff when an authorized operator is available, or at the beginning of the next task's acquisition **before** starting any new feature. Do not delay acknowledgement of the successful PR merge or create another approval checkpoint merely to report the local state.

**Owner and preauthorization:** Founder/local operator owns postmerge checkout
mutation by default. For a new `feature/* -> dev` Source task, include the
following bounded clause in its original Founder Source-approval work order
and verify that the Founder explicitly approved it at task admission:
"For this authorized objective and its resulting feature PR to protected
`dev`, I additionally preauthorize exactly one safe post-Founder-merge
local checkout release by one separately admitted exclusive native Child
in the same physical checkout. This permission becomes usable only after
the Founder merge and required exact-merge-SHA checks are verified and
origin/ref/ownership/locks, all tracked/untracked/ignored/generated WIP,
and a safe switch plus fast-forward-only `dev` transition are freshly
verified. Root stays read-only; the prior Writer does not silently retain
ownership. STOP without mutation on missing evidence or unsafe state.
The grant ends on one recorded PASS or STOP and cannot authorize Source
changes, protected merge, deployment, additional checkout or cleanup."
A valid Founder approval containing this clause covers the conditional
postmerge maintenance; do not request a second Founder approval solely
to repeat it after the merge. Verify the clause at original task admission,
not first during postmerge release. Its absence is **not** implicit
permission: retain Founder/local operator ownership, or obtain specific
Founder authority; never treat an Issue link, Skill, prior Child or
successful PR merge as Child mutation authorization. Root may only inspect
and hand off; a new/reused Child must independently prove exclusive
maintenance ownership before acting.
