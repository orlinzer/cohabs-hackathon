# AGENTS.md — Cohabs Meetups (`cohabs-hackathon`)

Single source of truth for AI coding agents working in `cohabs-hackathon` (mobile-first Cohabs coliving community matching platform).

## Quick Commands

```sh
./run.sh git-hooks-init        # Install local pre-commit & pre-push hooks
./run.sh validate-sh           # Validate POSIX shell scripts
./run.sh validate-md           # Validate Markdown links, stubs, and hygiene
./run.sh test                  # Run full verify (typegen, tsc, eslint, unit tests, build)
./run.sh version-update <X.Y.Z> # Bump & sync VERSION.txt, package.json, package-lock.json
./run.sh pr-dev-to-main        # Open release PR dev -> main (only when explicitly requested)
```

For DB/Drizzle changes, also run `npm run test:integration` with PostgreSQL running.

## Workflow (Two-Track + PR-Only)

1. **Branch from `dev`:** `git checkout dev && git pull origin dev && git checkout -b feature/<short-name>` (or `bugfix/<short-name>`).
2. **Choose rigor track** (see [docs/workflow/sdlc.md](./docs/workflow/sdlc.md)):
   - **Track A (Full 11-Step SDLC):** For new features, schema/API/auth/RBAC/behavioral changes — check/update Plan -> Requirements -> Design (with verification logs) -> Implement -> Test -> log Implementation verification.
   - **Track B (Fast-Track):** For typos, docs, CI/workflow tweaks, and isolated non-behavioral fixes — edit -> verify -> log a concise row in `docs/design/implementation-verification.md`.
3. **Verify locally:** Run `./run.sh validate-sh`, `./run.sh validate-md`, and `./run.sh test`.
4. **Bump version & open PR to `dev`:** Run `./run.sh version-update <X.Y.Z>`, push only your `feature/*` or `bugfix/*` branch, and open a PR targeting `dev` (`gh pr create --base dev --head <branch>`). **Stop there — only the human owner merges.**

## Boundaries

### Always

- Enforce strict TypeScript (no `any`), validate API/Server Action payloads with `zod`, and design mobile-first (`390px` viewport first).
- Keep the warm Cohabs editorial aesthetic (`#F8F1E7`, `#141413`, `#BDD1FF`, `#C2E5CE`, `#D9DFEA`, `Newsreader` + `Geist`).
- Keep pure Node-testable modules (`src/lib/{matcher,cohabs-app-data,cohabs-perks,cohabs-profile-catalog,remembered-accounts,admin-user-policy,version,gemini-config,video-storyboard}.ts`) free of `server-only`, React, and DB imports.

### Ask First

- Changing auth routes, owner RBAC (`INITIAL_ADMIN_EMAIL` / `orlinzer@gmail.com`), Drizzle schemas, or deployment configs.
- Any product/design choice that conflicts with locked Plan, Requirements, or Design specs.

### Never

- Commit, push, or merge directly onto `dev` or `main` (Ruleset-enforced PR-only).
- Run `gh pr merge`, `git merge dev`, or auto-merge any PR.
- Add peer-to-peer payment sharing/bill splitting (`/account?view=payments` stays read-only).
- Allow unauthenticated passwordless user switching (`DEMO_MODE=false` default) or create `middleware.ts`.
- Commit `.env`, API keys, secrets, or hardcoded private IPs.

## Key Invariants

- **Single-Repo Layout:** `src/`, `drizzle/`, `data/`, `public/`, `.do/app.yaml`, `.github/workflows/`, `app-scripts/`, `docs/`, and POSIX `scripts/*.sh` live in this repo.
- **Next.js 16 `cacheComponents: true`:** Wrap components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` in `<Suspense>`; call `await connection()` in dynamic `GET` handlers (`/api/community`, `/api/health`, `/api/version`).
- **Next.js 16 Proxy:** Route protection lives in `src/proxy.ts` (never `middleware.ts`).
- **DigitalOcean Dev DB:** `app-scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` without `CREATE SCHEMA` and strips `sslmode` when `DATABASE_CA_CERT` is set.
- **Owner-Only Admin & Auth:** Protect `/feed`, `/home`, `/chat`, `/perks`, `/matches`, `/explore`, `/meetups`, `/onboarding`, `/account`, `/join/[code]`, `/dashboard`, `/admin`, and `/api/community/*`; store only `{ email, name, initials, lastSignedInAt }` in `cohabs_remembered_accounts_v1`.

## Progressive Disclosure

- [docs/workflow/sdlc.md](./docs/workflow/sdlc.md) — Two-Track SDLC workflow & verification gates.
- [docs/workflow/git-branching.md](./docs/workflow/git-branching.md) — PR-only branching rules & GitHub Ruleset details.
- [docs/README.md](./docs/README.md) — Full documentation index (Plans, Requirements, Design, ADRs).
- [docs/plans/README.md](./docs/plans/README.md) · [docs/requirements/README.md](./docs/requirements/README.md) · [docs/design/system-architecture.md](./docs/design/system-architecture.md)
