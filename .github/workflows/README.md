# CI / CD (GitHub Actions)

This replaces the previous CircleCI setup (`.circleci/`).

## Workflows

| File               | Trigger                                      | Purpose                                                                                                                                                                                                         |
| ------------------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pr-checks.yml`    | `pull_request` → `main`, and `workflow_call` | Install, biome check, typecheck, unit tests, integration tests, end-to-end tests, GraphQL codegen check, API Docker build and start, front build. Computes the calendar version and the Nx affected projects.   |
| `deployments.yml`  | `push` → `main`                              | Runs `pr-checks` (which pushes the API image + builds the front), then deploys whatever is affected: the API first, then the front. **No manual approval** — merge to `main` deploys automatically.             |
| `deploy-api.yml`   | `workflow_call`                              | Runs Drizzle migrations, **then** deploys the API to the VPS (Dokploy) and waits until `/health` answers with the new version only, then tags the image `latest` and creates an `api@<version>` GitHub release. |
| `deploy-front.yml` | `workflow_call`                              | Deploys the front bundle to Firebase Hosting, then creates a `front@<version>` GitHub release.                                                                                                                  |

The `claude.yml` / `claude-code-review.yml` workflows are unrelated and left untouched.

## Affected-based execution

`nrwl/nx-set-shas` + `nx affected` only run checks/deploys for projects touched by the
change. `deploy-api` runs when `api` is affected; `deploy-front` runs when `front` is affected
(`firebase.json` and `.firebaserc` count as front files).

A change to `.github/`, `docker/` or the shared test matchers affects no project (`.nxignore`), so
it deploys nothing, but it runs every check (`checked_projects` and `nx_run` in `pr-checks.yml`).

The end-to-end tests (`apps/e2e`) depend on both applications: any change to the API or to the front runs
them, and a failure stops the deployment. The report of a failed run, with its traces, is in the
`e2e-test-report` artifact: `bunx playwright show-report <folder>/html`.

## API deployment

- `docker/check-api-image.sh` starts the image in production mode, next to an empty database, before
  it is pushed. A new required environment variable makes it fail: add it to the script, and to
  Dokploy before the merge.
- The API runs in 2 containers, replaced one after the other. After the deployment, the workflow asks
  for `https://api.wishlistapp.fr/health` until only the new version answers, for up to 5 minutes
  (`.github/actions/deploy-to-vps/wait-for-version.sh`). The version comes from the image
  (`API_VERSION`): do not set this variable in Dokploy.
- When the new version does not take over, the workflow fails and the front is not deployed. These
  settings of the application in Dokploy (Swarm Settings) bring the previous version back by themselves:
  - Health check: `["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://127.0.0.1:3000/health"]`
    (the image has no `curl`), Interval, Timeout and Start period 5 seconds, Retries 10
  - Update config: Parallelism 1, Delay 10 seconds, Failure action Rollback, Monitor 30 seconds,
    Max failure ratio 0, Order Start first

## Versioning

Calendar version `YYYY.MM.DD.<short_sha>` (same scheme as before). Used as the Docker image
tag, the `VITE_APP_VERSION` of the front bundle, and the GitHub release tag.

## Required secrets

Set these as repository secrets (and/or on the `production` environment for the deploy jobs):

### Docker Hub (API image push)

- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`

### VPS / Dokploy (API deploy)

- `VPS_API_URL`
- `VPS_API_KEY`
- `DOKPLOY_API_APPLICATION_ID`

### Database (Drizzle migrations — `production` environment)

- `DB_HOST`
- `DB_PORT`
- `DB_USERNAME`
- `DB_PASSWORD`
- `DB_NAME`

### Tailscale (Drizzle migrations)

- `TAILSCALE_OAUTH_CLIENT_ID`
- `TAILSCALE_OAUTH_SECRET`

> The runner joins the Tailscale network to reach the database.

### Firebase (front deploy)

- `FIREBASE_SERVICE_ACCOUNT` — the service-account JSON (the previous `FIREBASE_JSON`).

The built-in `GITHUB_TOKEN` is used to create releases (no GitHub App token needed).
