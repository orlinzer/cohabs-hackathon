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
   - Dynamic `GET` handlers that do not read `cookies()` (`GET /api/health`, `GET /api/pantry`) **must** call `await connection()` from `next/server`.
   - Components reading `cookies()`, `usePathname()`, `useParams()`, or `searchParams` **must** sit inside `<Suspense>` boundaries (`AccountAuthCard`, `BottomNav`, `DashboardContent`, `AdminContent`, `JoinInvitePage`).
2. **Next.js 16 Proxy (`cohab-hackathon-ui/src/proxy.ts`):**
   - Route protection lives in `src/proxy.ts` (never `middleware.ts`), guarding `/dashboard/:path*` and `/admin/:path*` optimistically while `src/lib/auth.ts` enforces full DB session & role verification.
3. **DigitalOcean Dev Database (`cohab-hackathon-ui/scripts/migrate.mjs` & `src/db/index.ts`):**
   - `scripts/migrate.mjs` applies `drizzle/*.sql` directly in `public` using `pg_advisory_lock(74839201)` and `"__drizzle_migrations"` **without** executing `CREATE SCHEMA` (avoids SQLSTATE `42501: permission denied for database db`).
   - Both `src/db/index.ts` and `scripts/migrate.mjs` strip `sslmode` from `DATABASE_URL` when `DATABASE_CA_CERT` is present so `node-postgres` trusts the DigitalOcean CA certificate without `SELF_SIGNED_CERT_IN_CHAIN`.
4. **Build-Time DB Independence:**
   - `getPool()` initializes lazily on first query so `next build` succeeds in CI with no `DATABASE_URL`.
5. **Pure Split Module (`cohab-hackathon-ui/src/lib/split.ts`):**
   - Uses `import type` only so `node --test src/lib/split.test.ts` runs directly in Node.
6. **App Platform `NODE_ENV` Scope (`cohab-hackathon-ui/.do/app.yaml`):**
   - `NODE_ENV=production` is scoped to `RUN_TIME` only so `npm install` includes `devDependencies` during build.

---

## 3. Client State & Live Sync

- `PantryProvider` (`cohab-hackathon-ui/src/components/pantry-provider.tsx`) hydrates immediately from `data/SEED_CATALOG.json`, syncs with `GET /api/pantry?houseId=...` on mount, on window `focus`, and every 12s while the tab is visible.
- Per-device `activeMemberId` (`cohabs_active_member_id`) and `activeHouseId` (`cohabs_active_house_id`) live in `localStorage` so multiple phones can test different personas simultaneously without overwriting each other.
- Offline fallback (`cohabs_pantry_state_v2`) allows UI demos even without Postgres running.
