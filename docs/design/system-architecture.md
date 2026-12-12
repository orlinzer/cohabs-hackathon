# System Architecture — Cohabs Pantry

## 1. Multi-Submodule Topology

```text
cohabs-hackathon (Parent Orchestration Repo)
├── cohab-hackathon-ui/          # Next.js 16 UI, APIs, Drizzle migrations, DO App Platform CI/CD
├── cohab-hackathon-scriper/     # On-demand Belgian supermarket scraper (Open Prices + Postgres)
├── docs/                        # Shared specs, architecture, design docs, and ADRs
├── scripts/ + run.sh            # POSIX command runner modeled on linzer-examples-ffapp
└── docker-compose.yml           # Postgres 17 + UI web + optional scraper profile
```

### Deployment Flow
- **`cohab-hackathon-ui`** contains its own `.do/app.yaml`, `.github/workflows/deploy.yml`, `Dockerfile`, `data/SEED_CATALOG.json`, and `scripts/migrate.mjs` so DigitalOcean App Platform deploys directly whenever `cohab-hackathon-ui` pushes to `main`.
- **`cohab-hackathon-scriper`** runs on demand locally via `./run.sh scrape` or `docker compose --profile scraper run --rm scraper`, writing directly into the shared `products` and `scrape_runs` tables.
- **`cohabs-hackathon`** pins verified commits of both submodules and runs `.github/workflows/ci.yml` (`./run.sh validate-sh` and `docker compose config`).

---

## 2. Critical Engineering Invariants

1. **Next.js 16 `cacheComponents: true` (`cohab-hackathon-ui/next.config.ts`):**
   - Dynamic `GET` handlers that do not read `cookies()` (`GET /api/health`, `GET /api/pantry`, `GET /api/community`) **must** call `await connection()` from `next/server`.
   - Components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` **must** sit inside `<Suspense>` boundaries (`AccountAuthCard`, `BottomNav`, `DashboardContent`, `AdminContent`, `JoinInvitePage`, `CommunityAuthGate`).
2. **Next.js 16 Proxy (`cohab-hackathon-ui/src/proxy.ts`):**
   - Route protection lives in `src/proxy.ts` (never `middleware.ts`), guarding `/feed/:path*`, `/home/:path*`, `/chat/:path*`, `/perks/:path*`, `/matches/:path*`, `/explore/:path*`, `/meetups/:path*`, `/onboarding/:path*`, `/pantry/:path*`, `/catalog/:path*`, `/batch/:path*`, `/account/:path*`, `/join/:path*`, `/dashboard/:path*`, and `/admin/:path*` optimistically while `src/lib/auth.ts` (`requireAuth()` / `requireRole("admin")`) enforces full DB session & role verification inside `<Suspense>` boundaries (`/pitch` remains intentionally open as the live auditorium QR presentation screen).
   - `GET /login` and `GET /signup` accept `?switch=1` so an already-authenticated user can sign into or create a different account cleanly without triggering an auto-redirect away from `/login` before authenticating.
   - Authentic 5-tab Cohabs mobile app navigation lives in `src/components/app-shell.tsx` (`Feed` `/feed`, `Home` `/home`, `Chat` `/meetups`, `Community` `/matches` + `/explore`, `You` `/account` + `/perks`), paired with official `@hackathon/ui` components (`src/components/ui/*`, `src/components/hackathon/*`), `src/lib/gemini-matcher.ts` (server-only `@google/genai` 3-stage pipeline), `NotificationCenterModal` (Web Notification demo push + Daily/Weekly Summary digest preview), and additive Postgres schemas `0005`–`0007`.
3. **DigitalOcean Dev Database (`cohab-hackathon-ui/scripts/migrate.mjs` & `src/db/index.ts`):**
   - `scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` using `pg_advisory_lock(74839201)` and `"__drizzle_migrations"` **without** executing `CREATE SCHEMA` (avoids SQLSTATE `42501: permission denied for database db`).
   - Both `src/db/index.ts` and `scripts/migrate.mjs` strip `sslmode` from `DATABASE_URL` when `DATABASE_CA_CERT` is present so `node-postgres` trusts the DigitalOcean CA certificate without `SELF_SIGNED_CERT_IN_CHAIN`.
4. **Build-Time DB Independence:**
   - `getPool()` initializes lazily on first query so `next build` succeeds in CI with no `DATABASE_URL`.
5. **Pure Testable Utilities (`cohab-hackathon-ui/src/lib/matcher.ts`, `cohabs-app-data.ts`, `cohabs-perks.ts`, `split.ts` & `remembered-accounts.ts`):**
   - Keep `matcher.ts`, `cohabs-app-data.ts`, `cohabs-perks.ts`, `split.ts`, and `remembered-accounts.ts` free of `server-only`, React, and DB imports so `node --test` runs them directly in Node.
6. **App Platform `NODE_ENV` Scope (`cohab-hackathon-ui/.do/app.yaml`):**
   - `NODE_ENV=production` is scoped to `RUN_TIME` only so `npm install` includes `devDependencies` during build, and `DEMO_MODE` defaults to `"false"` for credentialed authentication.

---

## 3. Client State, Remembered Accounts & Live Sync

- `CommunityProvider` (`cohab-hackathon-ui/src/components/community-provider.tsx`) receives verified `initialUser` from `src/app/(community)/layout.tsx`, hydrates initial state from `data/SEED_COMMUNITY.json`, syncs with `GET /api/community?houseId=...` on mount, on window `focus`, and every 12s while the tab is visible, and redirects to `/login` on HTTP `401`.
- The server resolves `currentMemberId` automatically via `house_members.user_id` (`ensureLinkedCommunityMember`) so signed-in actions always map cleanly to the authenticated user's resident profile (provisioning default interests/availability on first login so new signups see immediate matches).
- `cohabs_remembered_accounts_v1` in `localStorage` (`src/lib/remembered-accounts.ts`) persists **only** `{ email, name, initials, lastSignedInAt }` (never passwords or session tokens) on the current device even after Sign Out, rendering one-tap email prefill + inline **Forget** / **Forget all** buttons directly on `/login`.
- Per-device `cohabs_active_house_id` lives in `localStorage` while offline snapshot fallback uses `cohabs_community_state_v1`.
