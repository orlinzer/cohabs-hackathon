# ADR-005: Single-Repository Consolidation (`v0.13.0`)

- **Status:** Accepted
- **Date:** 2026-12-12
- **Supersedes:** [ADR-001](./ADR-001-submodule-architecture.md) (after decoupling `cohab-hackathon-scriper` in `v0.12.1`)

## Context
After detaching `cohab-hackathon-scriper` in `v0.12.1`, every feature PR had to coordinate commits, branches, and PR merges across two separate Git repositories (`orlinzer/cohab-hackathon-ui` and `orlinzer/cohabs-hackathon`), causing submodule gitlink skew and multi-PR merge conflicts on `dev`.

## Decision
1. Remove the `cohab-hackathon-ui` git submodule and `.gitmodules`, moving all Next.js 16 application files (`src/`, `public/`, `data/`, `drizzle/`, `.do/`, `Dockerfile`, `package.json`, `tsconfig.json`, etc.) directly into the root of `orlinzer/cohabs-hackathon`.
2. Rename the application Node script folder from `scripts/` to `app-scripts/` (`app-scripts/migrate.mjs`, `app-scripts/build-seed-from-mock.mjs`), keeping POSIX `./run.sh` helper scripts strictly in `scripts/*.sh`.
3. Consolidate GitHub Actions (`.github/workflows/ci.yml` on `dev`/`main` PRs & pushes; `.github/workflows/deploy.yml` on pushes to `main`) and `.do/app.yaml` (`github.repo: orlinzer/cohabs-hackathon`) into the single repository, while disabling automatic push deploys in the legacy `orlinzer/cohab-hackathon-ui` repo.

## Consequences
- Every feature, migration, test suite, doc update, and release promotion now spans **one branch and one PR**.
- Zero submodule gitlink skew or cross-repo PR orchestration overhead.
- Production DigitalOcean App Platform deployments trigger automatically from `orlinzer/cohabs-hackathon` `main` via `.github/workflows/deploy.yml`.
