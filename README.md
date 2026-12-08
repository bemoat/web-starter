# Payload Cloudflare Template

## Development workflow

Use native PStack and Codex within the Founder-approved scope. See [repository instructions](AGENTS.md).

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bemoat/web-starter)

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

Web Starter feature work targets protected `dev`. Verify its live ruleset. It currently requires `check` from GitHub App 15368. Follow the [repository review and delivery instructions](AGENTS.md#review-and-delivery). The Founder alone merges protected branches.

### Local command effects

| Command | Effects to account for |
| --- | --- |
| `pnpm run lint` | Runs ESLint across the repository. |
| `pnpm run typecheck` | Runs TypeScript with `--noEmit`; inspect TypeScript configuration for incremental outputs. |
| `pnpm run check` | Runs lint, typecheck, and every integration test. Integration tests use persisted local D1 state. |
| `pnpm run test:int -- tests/int/<spec>.int.spec.ts` | Configures `.wrangler-test/state/v3`. Determine whether selected tests reach it and verify any applicable fixture. |
| `pnpm run test:e2e -- tests/e2e/<spec>.spec.ts` | Loads `dotenv/config` through Playwright, starts `pnpm dev`, uses `.wrangler-test/e2e`, can push Payload schema and generated types, changes test data, and writes Playwright reports and results. |
| `pnpm run test` | Runs integration and E2E suites and combines database, server, secret-file, generated-file, and report effects. |
| `pnpm run dev` | Starts Next.js. Payload development can generate types and push schema changes to the bound D1 database. |
| `pnpm run devsafe` | Deletes `.next` and `.open-next`, then starts Next.js. |
| `pnpm run build` | Runs `next build`, writes build output, and uses `.wrangler-build/state/<pid>`. |
| `pnpm run generate:types` | Rewrites `cloudflare-env.d.ts` and `src/payload-types.ts`. |


## How it works

Wrangler simulates D1 and R2 locally for development. Deployed Workers use the resources in the top-level `wrangler.jsonc`.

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

Run `pnpm dev` for local development or `pnpm preview` to build and run the Worker locally. Neither command requires Cloudflare credentials. The preview script uses Wrangler's `--local` option because the D1 binding also supports remote migrations. Upgrading from the old `dev` binding configuration selects a new local database and bucket. Wrangler keeps the old local state on disk.

## Deployments

1. In a derived project, set the Worker name, D1 database name and ID, and R2 bucket name in `wrangler.jsonc` to resources you own. Keep `remote: true` on the D1 binding so Payload can apply migrations to that database during deployment.
2. Set `PAYLOAD_SECRET` as a Worker runtime secret. It is separate from the Workers Builds environment.
3. Connect the repository in [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/). Select your production branch, leave the Build command blank, and set the Deploy command to `pnpm run deploy`. Disable preview builds unless you configure them separately with isolated resources.
4. For a schema change, run `pnpm payload migrate:create` and commit the generated migration before deploying.

`pnpm run deploy` builds the Worker with OpenNext before it changes D1. It then runs Payload's pending migrations against the top-level D1 binding and publishes with OpenNext only if migration succeeds. The build credentials must have access to that D1 database and permission to deploy the Worker.

D1 migrations and Worker deployment are separate operations. Every migration must leave the previously deployed Worker able to read and write D1, even if publishing the new Worker fails. For a breaking schema change, add the new schema first and deploy code that no longer uses the old schema. Remove the old schema in a later release, after you no longer need to roll back to a Worker that uses it. Rolling back a Worker does not roll back D1.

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
