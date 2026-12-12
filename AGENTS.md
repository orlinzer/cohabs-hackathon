# Workspace Rules — Cohabs Meetups (`cohabs-hackathon`)

## Mandatory SDLC, PR-Only Branching & Verification Workflow (Always Follow Before Implementing Anything)
Modeled on `linzer-examples-ffapp`, **every human and AI agent MUST execute these steps in exact order** ([docs/workflow/sdlc.md](./docs/workflow/sdlc.md) and [docs/workflow/git-branching.md](./docs/workflow/git-branching.md)):
1. **Checkout new branch from `dev`:** `git checkout dev && git pull origin dev && git checkout -b feature/<short-name>` (or `bugfix/<short-name>`). **Never commit, push, or merge directly onto `main` or `dev`.**
2. **Check Plan conflicts:** Inspect [docs/plans/README.md](./docs/plans/README.md) for conflicts against the user prompt; resolve cleanly or ask clarifying questions if needed.
3. **Update Plan + log:** Update [docs/plans/README.md](./docs/plans/README.md) if needed and record the check in [docs/plans/plan-verification.md](./docs/plans/plan-verification.md).
4. **Check Requirements conflicts (vs. Requirements & Plan):** Inspect `docs/requirements/*` and the updated Plan for conflicts or gaps; resolve or ask clarifying questions if needed.
5. **Update Requirements + log:** Update affected `STK`/`FR`/`NFR`/`ARC`/`TEC` + `implementation-status.md` if needed and record the check in [docs/requirements/requirements-verification.md](./docs/requirements/requirements-verification.md).
6. **Check Design conflicts (vs. Design, Requirements & Plan):** Inspect `docs/design/*` and `docs/adr/*` for conflicts; resolve or ask clarifying questions if needed.
7. **Update Design + log:** Update affected `docs/design/*` / `docs/adr/*` if needed and record the check in [docs/design/design-verification.md](./docs/design/design-verification.md).
8. **Update Implementation:** Implement changes strictly following the verified Plan, Requirements, and Design.
9. **Update & Run Tests:** Add/update tests for the new or fixed requirements, then run `./run.sh validate-sh` and `./run.sh test` (plus `npm run test:integration` for DB changes).
10. **Verify Non-Contradiction + log:** Verify the implementation fulfills all new requirements without contradicting any old requirements; sync `docs/requirements/implementation-status.md` and log observed checks in [docs/design/implementation-verification.md](./docs/design/implementation-verification.md).
11. **Bump Version & Open PR to `dev` (AI Agents MUST NOT Merge):** Before committing final changes for a PR, bump the semantic version via `./run.sh version-update <X.Y.Z>` (syncing `VERSION.txt`, `package.json`, and `package-lock.json`), push your `feature/*` or `bugfix/*` branch, and create a Pull Request targeting `dev` (`gh pr create --base dev --head <branch>`). **Never merge PRs or push directly to `dev` or `main` — only the human repository owner merges.** Open a `dev -> main` PR (`./run.sh pr-dev-to-main`) only when deployment is needed (merging `dev -> main` triggers `.github/workflows/deploy.yml` to DigitalOcean App Platform).

---

## Project Context
This is a single-repository, mobile-first Cohabs coliving community matching platform (**Cohabs Meetups** + resident app mockup + owner-protected Admin Console) for **Cohabs houses**. Payment sharing and bill splitting are explicitly out of scope.

## Architecture & Coding Constraints
- **Real-world credentialed auth & remembered accounts:** Never allow unauthenticated passwordless switching between users (`DEMO_MODE=false` default). Protect `/feed`, `/home`, `/chat`, `/perks`, `/matches`, `/explore`, `/meetups`, `/onboarding`, `/account`, `/join/[code]`, `/dashboard`, `/admin`, and `/api/community/*` with real sessions, provide **Sign out** and **Switch user** (`/login?switch=1`), and remember only `{ email, name, initials, lastSignedInAt }` on-device (`cohabs_remembered_accounts_v1`) with inline **Forget** buttons on `/login`.
- **Owner-only admin & User Management:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup and cannot be demoted or removed; other users start as `member` and admins manage roles, houses, and user removal in `/admin`.
- **Mobile-first UI:** Design for a 390px viewport first, scaling cleanly to desktop.
- **Visual Language:** Warm Cohabs editorial aesthetic (`#F8F1E7` cream canvas, `#141413` ink, `#BDD1FF` pill CTAs, `#C2E5CE` mint cards, `#D9DFEA` filter pills, `Newsreader` editorial serif + `Geist` sans).
- **Zero Payment Sharing:** Do not implement peer-to-peer cost splitting or batch cart accounting; keep `/account?view=payments` as a read-only native Cohabs rent-status mockup.
- **Persistence:** Reuse PostgreSQL + Drizzle ORM (`src/db/`), with `localStorage` fallback when offline.
- **Type Safety:** Strict TypeScript. No `any`. Validate API/Server Action payloads with `zod`.
- **Dependencies:** Keep dependency footprint minimal.

## Verification
- After every milestone, run `./run.sh validate-sh` and `./run.sh test` (which runs `npm run verify`: `next typegen`, `tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build`) and fix all TypeScript/lint errors before logging results and opening PRs to `dev`.

## Codebase Handoff & Invariants
Read `docs/README.md`, `docs/plans/README.md`, `docs/requirements/README.md`, `docs/workflow/sdlc.md`, and `docs/design/system-architecture.md` before modifying database, auth, scripts, or deployment files. Key invariants:
- **Single-Repo Directory Layout (`v0.13.0`):** Application code (`src/`), Drizzle migrations (`drizzle/`), seed data (`data/`), static assets (`public/`), `.do/app.yaml`, `.github/workflows/{ci,deploy}.yml`, and Node app scripts (`app-scripts/migrate.mjs`, `app-scripts/build-seed-from-mock.mjs`) live directly in `cohabs-hackathon` alongside docs (`docs/`) and POSIX `./run.sh` scripts (`scripts/*.sh`). Legacy `cohab-hackathon-scriper` and `cohab-hackathon-ui` submodules have been detached.
- **Next.js 16 `cacheComponents: true`:** Wrap components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` in `<Suspense>`, and call `await connection()` in dynamic `GET` route handlers (`/api/community`, `/api/health`, `/api/version`).
- **Next.js 16 Proxy:** Route protection lives in `src/proxy.ts` (do not create `middleware.ts`).
- **DigitalOcean Dev DB:** `app-scripts/migrate.mjs` (`npm run db:migrate` / `./run.sh migrate`) applies `drizzle/*.sql` directly in `public` without `CREATE SCHEMA` (avoids SQLSTATE `42501`), and strips `sslmode` when `DATABASE_CA_CERT` is present.
- **Owner-Only Admin Bootstrap:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup; all others start as `member`.
- **Pure Node-testable modules:** Keep `src/lib/matcher.ts`, `src/lib/cohabs-app-data.ts`, `src/lib/cohabs-perks.ts`, `src/lib/cohabs-profile-catalog.ts`, `src/lib/remembered-accounts.ts`, `src/lib/admin-user-policy.ts`, `src/lib/version.ts`, `src/lib/gemini-config.ts`, and `src/lib/video-storyboard.ts` free of `server-only`, React, and DB imports so `npm test` runs directly in Node.
