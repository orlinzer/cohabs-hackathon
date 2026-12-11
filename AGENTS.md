# Workspace Rules — Cohabs Batch Grocery Demo

## Mandatory SDLC, PR-Only Branching & Verification Workflow (Always Follow Before Implementing Anything)
Modeled on `linzer-examples-ffapp`, **every human and AI agent MUST execute these steps in exact order** ([docs/workflow/sdlc.md](./docs/workflow/sdlc.md) and [docs/workflow/git-branching.md](./docs/workflow/git-branching.md)):
1. **Checkout new branch from `dev`:** `git checkout dev && git pull origin dev && git checkout -b feature/<short-name>` (or `bugfix/<short-name>`). **Never commit, push, or merge directly onto `main` or `dev`.**
2. **Check Plan conflicts:** Inspect [docs/plans/README.md](./docs/plans/README.md) for conflicts against the user prompt; resolve cleanly or ask clarifying questions if needed.
3. **Update Plan + log:** Update [docs/plans/README.md](./docs/plans/README.md) if needed and record the check in [docs/plans/plan-verification.md](./docs/plans/plan-verification.md).
4. **Check Requirements conflicts (vs. Requirements & Plan):** Inspect `docs/requirements/*` and the updated Plan for conflicts or gaps; resolve or ask clarifying questions if needed.
5. **Update Requirements + log:** Update affected `STK`/`FR`/`NFR`/`ARC`/`TEC` + `implementation-status.md` if needed and record the check in [docs/requirements/requirements-verification.md](./docs/requirements/requirements-verification.md).
6. **Check Design conflicts (vs. Design, Requirements & Plan):** Inspect `docs/design/*` and `docs/adr/*` for conflicts; resolve or ask clarifying questions if needed.
7. **Update Design + log:** Update affected `docs/design/*` / `docs/adr/*` if needed and record the check in [docs/design/design-verification.md](./docs/design/design-verification.md).
8. **Update Implementation:** Implement changes across the target repos strictly following the verified Plan, Requirements, and Design.
9. **Update & Run Tests:** Add/update tests for the new or fixed requirements, then run `./run.sh validate-sh` and `./run.sh test` (plus `npm --prefix cohab-hackathon-ui run test:integration` for DB changes).
10. **Verify Non-Contradiction + log:** Verify the implementation fulfills all new requirements without contradicting any old requirements; sync `docs/requirements/implementation-status.md` and log observed checks in [docs/design/implementation-verification.md](./docs/design/implementation-verification.md).
11. **Push Feature Branch & Open PR to `dev` (AI Agents MUST NOT Merge):** Push your `feature/*` or `bugfix/*` branch and create a Pull Request targeting `dev` (`gh pr create --base dev --head <branch>`). **Never merge PRs or push directly to `dev` or `main` — only the human repository owner merges.** Open a `dev -> main` PR only when deployment is needed (e.g., deploying `cohab-hackathon-ui` to DigitalOcean App Platform).

---

## Project Context
This is a mobile-first coliving weekly pantry, batch replenishment, cent-exact EUR cost-splitting, owner-protected Admin Console, and on-demand Belgian supermarket scraper platform for **Cohabs Maison Louise (Ixelles, Brussels)**.

## Architecture & Coding Constraints
- **Real-world credentialed auth & remembered accounts:** Never allow unauthenticated passwordless switching between users (`DEMO_MODE=false` default). Protect `/pantry`, `/catalog`, `/batch`, `/account`, `/join/[code]`, `/dashboard`, `/admin`, and `/api/pantry/*` with real sessions, provide **Sign out** and **Switch user** (`/login?switch=1`), and remember only `{ email, name, initials, lastSignedInAt }` on-device (`cohabs_remembered_accounts_v1`) with inline **Forget** buttons on `/login`.
- **Owner-only admin & User Management:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup and cannot be demoted; other users start as `member` and admins manage user roles in `/admin`.
- **Mobile-first UI:** Design for a 390px viewport first, scaling cleanly to desktop.
- **Visual Language:** Warm, clean, modern coliving aesthetic (off-white background `#FAF8F5`, deep charcoal text `#1C1917`, warm terracotta/olive accents `#C85A32` / `#3D5A45`, generous whitespace, rounded cards).
- **No external supermarket APIs in the web UI:** Use `cohab-hackathon-ui/data/SEED_CATALOG.json` (mirrored from `docs/SEED_CATALOG.json`) as the seed catalog; live supermarket syncing lives exclusively in the on-demand `cohab-hackathon-scriper` submodule.
- **Persistence:** Reuse PostgreSQL + Drizzle ORM (`cohab-hackathon-ui/src/db/`), with `localStorage` fallback when offline.
- **Type Safety:** Strict TypeScript. No `any`. Validate API/Server Action payloads with `zod`.
- **Dependencies:** Keep dependency footprint minimal.

## Verification
- After every milestone, run `./run.sh validate-sh` and `./run.sh test` (which runs `verify` across `cohab-hackathon-ui` and `cohab-hackathon-scriper`) and fix all TypeScript/lint errors before logging results and merging to `dev`.

## Codebase Handoff & Invariants
Read `docs/README.md`, `docs/plans/README.md`, `docs/requirements/README.md`, `docs/workflow/sdlc.md`, and `docs/design/system-architecture.md` before modifying database, auth, submodule, or deployment files. Key invariants:
- **Submodule Topology:** UI/API/migrations live in `cohab-hackathon-ui` (`orlinzer/cohab-hackathon-ui`); on-demand scraper lives in `cohab-hackathon-scriper` (`orlinzer/cohab-hackathon-scriper`); shared docs & `./run.sh` scripts live in this parent repo.
- **Next.js 16 `cacheComponents: true`:** Wrap components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` in `<Suspense>`, and call `await connection()` in dynamic `GET` route handlers (`/api/pantry`, `/api/health`).
- **Next.js 16 Proxy:** Route protection lives in `cohab-hackathon-ui/src/proxy.ts` (do not create `middleware.ts`).
- **DigitalOcean Dev DB:** `cohab-hackathon-ui/scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` without `CREATE SCHEMA` (avoids SQLSTATE `42501`), and strips `sslmode` when `DATABASE_CA_CERT` is present.
- **Owner-Only Admin Bootstrap:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup; all others start as `member`.
- **Pure split module:** Keep `cohab-hackathon-ui/src/lib/split.ts` free of `server-only`, React, and DB imports so `npm test` runs directly in Node.
