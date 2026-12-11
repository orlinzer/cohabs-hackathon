# Cohabs Pantry — Architecture & Engineering Handoff

This document is the technical reference for human engineers and AI coding agents continuing work on **Cohabs Pantry** (`orlinzer/cohabs-hackathon`).

For product goals, domain interfaces, and seed data, see:
- [PRD.md](./PRD.md) — Target demo flow and screen specs
- [DATA_MODEL.md](./DATA_MODEL.md) — TypeScript domain interfaces and EUR cost-split rules
- [SEED_CATALOG.json](./SEED_CATALOG.json) — Maison Louise house metadata, 6 initial housemates, 12 Brussels products, and 5 initial batch items
- [AGENTS.md](../AGENTS.md) — Workspace coding rules and invariants

---

## 1. Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- **UI:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `lucide-react` `^1.89.0`
- **Language:** TypeScript `^5` (`strict: true`, `allowImportingTsExtensions: true` in `tsconfig.json`)
- **Database & ORM:** PostgreSQL + Drizzle ORM `^0.45.4` + `pg` `^8.23.1` + `drizzle-kit` `^0.31.11`
- **Validation:** Zod `^4.6.7` (`zod`)
- **Testing:** Node.js built-in test runner (`node --test src/lib/split.test.ts`)
- **Containers & Cloud:** Docker / Docker Compose (`postgres:17-alpine` + `node:22-alpine`), GitHub Actions (`.github/workflows/deploy.yml`), DigitalOcean App Platform (`.do/app.yaml`, Frankfurt `fra`)

---

## 2. Directory & File Map

```text
.
├── .do/app.yaml                         # DigitalOcean App Platform spec (Dev PG + PRE_DEPLOY migrate + web)
├── .github/workflows/deploy.yml         # CI (typegen, tsc, lint, test, build) -> DigitalOcean deploy
├── Dockerfile                           # Multi-stage node:22-alpine container (runs db:migrate && next start)
├── docker-compose.yml                   # Local Postgres 17 + Next.js web container
├── drizzle.config.ts                    # Drizzle Kit config (schema -> src/db/schema.ts, out -> drizzle/)
├── drizzle/                             # Versioned SQL migrations + snapshot metadata
│   ├── 0000_friendly_warbound.sql       # users, sessions, user_role enum
│   └── 0001_rapid_bloodaxe.sql          # house_members, batch_items, batch_orders
├── scripts/migrate.mjs                  # Custom idempotent Postgres migration runner (DO Dev DB safe)
├── docs/
│   ├── ARCHITECTURE.md                  # This engineering & AI handoff guide
│   ├── DATA_MODEL.md                    # Core interfaces & split calculation specification
│   ├── PRD.md                           # Product Requirements Document
│   └── SEED_CATALOG.json                # Source of truth for products, EUR prices, and initial house state
└── src/
    ├── proxy.ts                         # Next.js 16 Proxy guarding /dashboard/* and /admin/*
    ├── db/
    │   ├── index.ts                     # Lazy pg.Pool singleton + DigitalOcean CA TLS config
    │   └── schema.ts                    # Drizzle tables (users, sessions, houseMembers, batchItems, batchOrders)
    ├── lib/
    │   ├── auth.ts                      # DAL: getCurrentUser, requireAuth, requireRole, hasRole
    │   ├── auth-service.ts              # User registration, login, role updates (admin bootstrap)
    │   ├── password.ts                  # Node crypto.scrypt + timingSafeEqual hashing
    │   ├── session.ts                   # HTTP-only cohabs_session cookie + SHA-256 DB session lookup
    │   ├── validation.ts                # Zod schemas for auth & RBAC
    │   ├── pantry-types.ts              # Domain & split breakdown TypeScript interfaces
    │   ├── pantry-validation.ts         # Zod schemas for Pantry API payloads
    │   ├── pantry-store.ts              # Drizzle persistence + SEED_CATALOG auto-seeding & reset
    │   ├── seed-data.ts                 # Typed wrapper over docs/SEED_CATALOG.json
    │   ├── split.ts                     # Pure EUR cost-splitting & WhatsApp/Tricount export formatter
    │   └── split.test.ts                # Unit tests for split.ts (node:test)
    ├── components/
    │   ├── app-shell.tsx                # Mobile-first 390px shell, sticky header, toast, 4-tab bottom nav
    │   ├── pantry-provider.tsx          # Client state + optimistic /api/pantry sync + localStorage fallback
    │   ├── persona-switcher.tsx         # 1-click Demo Persona Switcher modal & header trigger
    │   ├── order-manifest-modal.tsx     # Grouped aisle manifest, Copy WhatsApp/Tricount Summary, Send Order
    │   ├── account-auth-card.tsx        # Server Component surfacing existing auth status inside /account
    │   ├── account-preferences-client.tsx # Dietary tags, Home/Away toggle, Opt-In toggles, Reset Demo Data
    │   ├── login-form.tsx               # Client login form (useActionState)
    │   └── signup-form.tsx              # Client signup form (useActionState)
    └── app/
        ├── globals.css                  # Warm coliving palette (#FAF8F5, #1C1917, #C85A32, #3D5A45)
        ├── layout.tsx                   # Root layout & metadata
        ├── page.tsx                     # Redirects / -> /pantry
        ├── (pantry)/
        │   ├── layout.tsx               # Wraps Pantry routes in PantryProvider + AppShell
        │   ├── pantry/page.tsx          # House Pantry home screen
        │   ├── catalog/page.tsx         # Searchable Brussels Delhaize/Colruyt catalog
        │   ├── batch/page.tsx           # Weekly Batch Cart, savings banner, split table & export modal
        │   └── account/page.tsx         # Demo preferences, persona switcher, Reset Demo Data & auth card
        ├── login/page.tsx               # Preserved email/password sign-in route
        ├── signup/page.tsx              # Preserved account registration route
        ├── dashboard/page.tsx           # Preserved authenticated user dashboard (Proxy-protected)
        ├── admin/page.tsx               # Preserved admin RBAC management page (Proxy-protected)
        ├── actions/auth.ts              # Server Actions for signup, login, logout, updateUserRole
        └── api/
            ├── health/route.ts          # GET SELECT 1 DB healthcheck
            ├── auth/{signup,login,logout}/route.ts
            ├── me/route.ts              # GET current session user (401 if unauthenticated)
            ├── admin/users/route.ts     # GET all users (admin only)
            └── pantry/
                ├── route.ts             # GET full snapshot (auto-seeds on first read)
                ├── members/[id]/route.ts # PATCH isAwayThisWeek / dietary
                ├── batch/route.ts       # POST add or increment batch item
                ├── batch/[id]/route.ts  # PATCH quantity/status/splitMode/opt-ins; DELETE remove
                ├── orders/route.ts      # POST confirm simulated weekly order
                └── reset/route.ts       # POST reset DB back to docs/SEED_CATALOG.json
```

---

## 3. Database Schema & Migrations

### Tables (`src/db/schema.ts`)
1. **Authentication & RBAC (preserved)**
   - `users` (`id`, `name`, `email`, `password_hash`, `role` enum `member|admin`, `created_at`, `updated_at`)
   - `sessions` (`id`, `token_hash` SHA-256, `user_id` FK cascade, `expires_at`, `created_at`)
2. **Cohabs Pantry**
   - `house_members` (`id`, `name`, `room`, `avatar_initials`, `dietary`, `is_away_this_week`, `sort_order`, `updated_at`)
   - `batch_items` (`id`, `product_id`, `quantity`, `status`, `split_mode`, `opted_in_member_ids` JSONB `string[]`, `added_by_member_id`, `sort_order`, `updated_at`)
   - `batch_orders` (`id` uuid, `reference_code`, `total_eur` numeric(10,2), `active_member_count`, `summary_text`, `confirmed_by_member_id`, `created_at`)

### Seeding & Resetting
- `ensureSeeded()` in `src/lib/pantry-store.ts` automatically populates `house_members` and `batch_items` from `docs/SEED_CATALOG.json` inside a transaction on the first read when `house_members` is empty.
- `POST /api/pantry/reset` (triggered by **Reset Demo Data** in `/account`) clears `batch_orders`, `batch_items`, and `house_members` in a transaction and re-seeds from `docs/SEED_CATALOG.json`.

### Modifying the Schema
1. Edit `src/db/schema.ts`.
2. Generate SQL migration files: `npm run db:generate`.
3. Inspect the generated `.sql` file in `drizzle/` (avoid `CREATE SCHEMA` statements so DigitalOcean Dev DB remains compatible).
4. Apply locally: `npm run db:migrate`.
5. Commit both `src/db/schema.ts` and `drizzle/*` together — DigitalOcean runs `npm run db:migrate` automatically as a `PRE_DEPLOY` job.

---

## 4. Critical Engineering Invariants (Do Not Break)

1. **DigitalOcean Dev Database Migration Runner (`scripts/migrate.mjs`):**
   - DigitalOcean App Platform Dev Databases (`production: false`) do **not** grant `CREATE` privilege on database `db`. Calling Drizzle's built-in `migrate()` fails with `SQLSTATE 42501: permission denied for database db` because it runs `CREATE SCHEMA IF NOT EXISTS "public"`.
   - `scripts/migrate.mjs` deliberately executes `CREATE TABLE IF NOT EXISTS "__drizzle_migrations"` directly in the existing `public` schema under a PostgreSQL advisory lock (`pg_advisory_lock(74839201)`), reading `drizzle/meta/_journal.json` and splitting on `--> statement-breakpoint`. **Do not replace this with `drizzle-orm`'s default migrator while using a DO Dev Database.**
2. **DigitalOcean TLS & `pg.Pool` (`src/db/index.ts` & `scripts/migrate.mjs`):**
   - DigitalOcean injects `DATABASE_URL` with `?sslmode=require` and `DATABASE_CA_CERT` (`${db.CA_CERT}`). Both `src/db/index.ts` and `scripts/migrate.mjs` strip `sslmode` from the URL before passing `{ rejectUnauthorized: true, ca: DATABASE_CA_CERT }` to `pg.Pool`; otherwise `pg` overrides custom `ssl` options and throws `SELF_SIGNED_CERT_IN_CHAIN`.
3. **Build-Time DB Independence (`src/db/index.ts`):**
   - `getPool()` initializes `pg.Pool` lazily on first query, never at module import time. `next build` in GitHub Actions runs with **no** `DATABASE_URL` configured. Never run database queries at module top level.
4. **Next.js 16 `cacheComponents: true` Rules (`next.config.ts`):**
   - Dynamic `GET` Route Handlers that read DB state without reading `request` or `cookies()` (e.g., `/api/health`, `/api/pantry`) **must** call `await connection()` from `next/server` so Next.js does not evaluate or cache them at build time.
   - Server Components reading `cookies()` (`getCurrentUser()`, `requireAuth()`, `requireRole()`) or `searchParams` **must** sit inside a `<Suspense>` boundary (see `src/app/(pantry)/account/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/admin/page.tsx`).
5. **Next.js 16 Proxy (`src/proxy.ts`):**
   - Next.js 16 uses `src/proxy.ts` exporting `proxy` (replaces deprecated `middleware.ts`). It performs optimistic cookie presence redirects for `/dashboard/:path*` and `/admin/:path*`; actual session and role authorization always happens server-side in `src/lib/auth.ts` and API handlers.
6. **App Platform Build Env (`NODE_ENV` in `.do/app.yaml`):**
   - Keep `NODE_ENV=production` scoped to `RUN_TIME` only in `.do/app.yaml`. Scoping it to `BUILD_TIME` causes `npm install` to skip `devDependencies` (`tailwindcss`, `@tailwindcss/turbopack`, `typescript`) and breaks `npm run build`.
7. **Pure Split Module (`src/lib/split.ts`):**
   - `src/lib/split.ts` uses `import type` only so `node --test src/lib/split.test.ts` executes directly via Node's native TypeScript support without needing Next.js or `server-only`. Keep `src/lib/split.ts` free of `server-only`, React, or DB imports.

---

## 5. Client State & Demo Persona Architecture

- `PantryProvider` (`src/components/pantry-provider.tsx`) initializes immediately from `SEED_DATA` (`src/lib/seed-data.ts`) so pages render without layout shift, then hydrates from `GET /api/pantry`.
- Every house mutation updates client state optimistically, syncs to `/api/pantry/*`, and mirrors to `localStorage` (`cohabs_pantry_state_v1`). If Postgres is unavailable locally, mutations seamlessly fall back to `localStorage`.
- **Per-device Demo Persona:** `activeMemberId` (`cohabs_active_member_id` in `localStorage`, defaulting to `m1` / `Or`) is intentionally kept per-browser so multiple users/judges scanning the QR code on their own phones can switch personas independently while sharing the house pantry state in Postgres.
