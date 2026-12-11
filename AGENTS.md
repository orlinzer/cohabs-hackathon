# Workspace Rules — Cohabs Batch Grocery Demo

## Git Branching & Release Workflow (Mandatory)
For **every new feature or bugfix** in the parent repo (`cohabs-hackathon`) or submodules (`cohab-hackathon-ui`, `cohab-hackathon-scriper`), **always follow `dev` -> `feature/...` or `bugfix/...` -> `dev`**:
1. Start from `dev`: `git checkout dev && git pull origin dev && git checkout -b feature/<short-name>` (or `bugfix/<short-name>`). Never implement work directly on `main` or `dev`.
2. Commit and verify (`./run.sh validate-sh` and `./run.sh test`) on the `feature/*` or `bugfix/*` branch.
3. Merge completed work back into `dev` (`git checkout dev && git merge --no-ff <branch>`), delete the temporary branch, and push `origin dev`.
4. **Only merge `dev` into `main` when deployment is needed** (e.g., deploying `cohab-hackathon-ui` to DigitalOcean App Platform or cutting a release).

Read [docs/workflow/git-branching.md](./docs/workflow/git-branching.md) for multi-submodule steps and promotion commands.

---

## Project Context
This is a 24-hour hackathon MVP built on top of an existing Next.js (App Router) + TypeScript app with basic account management. The goal is a polished, mobile-first demo for a Cohabs coliving house in Ixelles, Brussels.

## Architecture & Coding Constraints
- **Preserve existing auth/account management:** Do not break, delete, or rewrite existing login/account routes. Add a non-destructive "Demo Persona Switcher" banner/modal so judges can switch between pre-seeded housemates in one click during the live pitch.
- **Mobile-first UI:** Design for a 390px viewport first (judges will scan a QR code on their phones), scaling cleanly to desktop.
- **Visual Language:** Warm, clean, modern coliving aesthetic (off-white background `#FAF8F5`, deep charcoal text `#1C1917`, warm terracotta/olive accents `#C85A32` / `#3D5A45`, generous whitespace, rounded cards).
- **No external supermarket APIs in the web UI:** Use `cohab-hackathon-ui/data/SEED_CATALOG.json` (mirrored from `docs/SEED_CATALOG.json`) as the seed catalog; live supermarket syncing lives exclusively in the on-demand `cohab-hackathon-scriper` submodule.
- **Persistence:** Reuse PostgreSQL + Drizzle ORM (`cohab-hackathon-ui/src/db/`), with `localStorage` fallback when offline.
- **Type Safety:** Strict TypeScript. No `any`. Validate API/Server Action payloads with `zod`.
- **Dependencies:** Keep dependency footprint minimal.

## Verification
- After every milestone, run `./run.sh validate-sh` and `./run.sh test` (which runs `verify` across `cohab-hackathon-ui` and `cohab-hackathon-scriper`) and fix all TypeScript/lint errors before reporting completion.

## Codebase Handoff & Invariants
Read `docs/README.md`, `docs/requirements/README.md`, and `docs/design/system-architecture.md` before modifying database, auth, submodule, or deployment files. Key invariants:
- **Submodule Topology:** UI/API/migrations live in `cohab-hackathon-ui` (`orlinzer/cohab-hackathon-ui`); on-demand scraper lives in `cohab-hackathon-scriper` (`orlinzer/cohab-hackathon-scriper`); shared docs & `./run.sh` scripts live in this parent repo.
- **Next.js 16 `cacheComponents: true`:** Wrap components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` in `<Suspense>`, and call `await connection()` in dynamic `GET` route handlers (`/api/pantry`, `/api/health`).
- **Next.js 16 Proxy:** Route protection lives in `cohab-hackathon-ui/src/proxy.ts` (do not create `middleware.ts`).
- **DigitalOcean Dev DB:** `cohab-hackathon-ui/scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` without `CREATE SCHEMA` (avoids SQLSTATE `42501`), and strips `sslmode` when `DATABASE_CA_CERT` is present.
- **Owner-Only Admin Bootstrap:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup; all others start as `member`.
- **Pure split module:** Keep `cohab-hackathon-ui/src/lib/split.ts` free of `server-only`, React, and DB imports so `npm test` runs directly in Node.
