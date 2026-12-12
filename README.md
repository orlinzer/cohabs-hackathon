# Cohabs Meetups (`cohabs-hackathon`)

Mobile-first Cohabs coliving community activity matching platform (**Cohabs Meetups** + resident app experience + Alfred assistant + owner-protected Admin Console + 22 Cohabs Perks) deployed from a single repository. Payment sharing and cost splitting are explicitly out of scope.

**Live Cloud App:** [https://cohabs-hackathon-2dp2h.ondigitalocean.app](https://cohabs-hackathon-2dp2h.ondigitalocean.app)

---

## Repository Structure

Consolidated into one repository (`v0.13.0`), separating the Next.js 16 application from POSIX operational scripts:

| Directory / File | Purpose |
| --- | --- |
| [`./src`](./src), [`./public`](./public), [`./data`](./data), [`./drizzle`](./drizzle) | Next.js 16 App Router UI, API routes, matching engine (`src/lib/matcher.ts`, `src/lib/gemini-matcher.ts`), Postgres/Drizzle schema & SQL migrations (`0000`–`0007`), static assets |
| [`./app-scripts`](./app-scripts) | Node application scripts (`app-scripts/migrate.mjs`, `app-scripts/build-seed-from-mock.mjs`) invoked via `npm run db:migrate` and `Dockerfile` |
| [`./run.sh`](./run.sh) + [`./scripts`](./scripts) | Unified POSIX CLI wrapper (`./run.sh start`, `test`, `migrate`, `validate-sh`, `pr-dev-to-main`, etc.) |
| [`./.do/app.yaml`](./.do/app.yaml) + [`./.github/workflows`](./.github/workflows) | DigitalOcean App Platform spec and GitHub Actions CI (`ci.yml`) & CD (`deploy.yml`) |
| [`./docs`](./docs/README.md) | PRD, Data Model, System Design, Requirements (`STK`/`FR`/`NFR`/`ARC`/`TEC`), ADRs, Usage & Scripts Convention |

---

## Quickstart

### 1. Clone & Start via `./run.sh` (Docker Compose)

```sh
git clone https://github.com/orlinzer/cohabs-hackathon.git
cd cohabs-hackathon
./run.sh start
```

Open [http://localhost:3000](http://localhost:3000) (or develop locally with `npm ci && npm run dev`).

### 2. Available `./run.sh` Commands

Run `./run.sh help` to list all commands:
- `./run.sh start` / `./run.sh stop` / `./run.sh restart` / `./run.sh build`
- `./run.sh migrate` — Apply Drizzle SQL migrations via `app-scripts/migrate.mjs`
- `./run.sh test` — Run `next typegen`, `tsc --noEmit`, `eslint`, unit tests, and `next build`
- `./run.sh validate-sh` — Validate POSIX shell syntax across `run.sh` and `scripts/*.sh`
- `./run.sh generate-video` — Generate the 2:30 16:9 narrated pitch `.mp4` (Playwright + Gemini TTS + `ffmpeg` -> `out/`; pass `--local` for all 9 scenes incl. `/admin`)
- `./run.sh pr-dev-to-main` — Open a `dev -> main` release PR (triggers `deploy.yml` on merge)
- `./run.sh version` / `./run.sh version-update <ver>` — Print or sync semantic version (`VERSION.txt`, `package.json`, `package-lock.json`; required before opening any PR to `dev`)

---

## Key Features Implemented

- **Cohabs Meetups & Native 5-Tab App (`/feed`, `/home`, `/meetups`, `/matches`, `/explore`, `/perks`, `/account`):** Editorial Cohabs aesthetic (`#F8F1E7`, `#141413`, `#BDD1FF`, `#C2E5CE`), guided 4-step `/onboarding`, Alfred proactive & Gemini hybrid matching, Web Notification & Digest center, native `Feedback` / `My stay` / `Payments` mockups, 22 partner perks, and live `/pitch` QR screen.
- **Owner-Only Admin Console (`/admin`):** Server-side RBAC (`requireRole("admin")`) with Ops Health & Retention Radar, isolated resident auto-matching, house management, and user management (`Grant/Revoke admin`, house assignment, and safe non-owner user removal).
- **Unified CI/CD & Version Check (`.github/workflows/{ci,deploy}.yml` & `GET /api/version`):** Every `dev`/`main` PR validates shell scripts, Docker Compose, Postgres 17 migrations + integration tests, TypeScript, ESLint, unit tests, and `next build`; merging `dev -> main` deploys automatically to DigitalOcean App Platform (`GET /api/version` exposes the deployed semantic version, `tag`, `commitSha`, and non-secret `ai` readiness).
- **Enabling Live Gemini API (Local & DigitalOcean):** Copy `.env.example` to `.env` and set `GEMINI_API_KEY` locally; for DigitalOcean App Platform production deploys, add a repository secret named `GEMINI_API_KEY` under **GitHub Settings → Secrets and variables → Actions** (passed via `.github/workflows/deploy.yml` into `.do/app.yaml`). Confirm `"ai": { "configured": true }` via `GET /api/version`.

---

## Documentation Hub

Start at [`docs/README.md`](./docs/README.md) for:
- [Usage & Getting Started](./docs/usage/README.md), [Live Demo & QA Playbook](./docs/usage/live-demo-and-test-flow.md), & [Short Pitch Video User Flow](./docs/usage/video-demo-user-flow.md)
- [11-Step SDLC & Verification Workflow](./docs/workflow/sdlc.md) & [Git Branching Workflow](./docs/workflow/git-branching.md)
- [Planning & Plan Verification](./docs/plans/README.md)
- [Requirements Analysis (`STK`, `FR`, `NFR`, `ARC`, `TEC`)](./docs/requirements/README.md)
- [System Architecture](./docs/design/system-architecture.md), [Design Verification](./docs/design/design-verification.md), & [Implementation Verification Log](./docs/design/implementation-verification.md)
- [Data & Storage](./docs/design/data-and-storage.md)
- [API & Integrations](./docs/design/api-and-integrations.md)
- [ADRs](./docs/adr/README.md)
- [Scripts Convention](./docs/workflow/scripts-convention.md)
