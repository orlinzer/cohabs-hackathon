# Planning Documentation — Cohabs Pantry

This directory contains the **Planning** baseline for **Cohabs Pantry — Maison Louise (`cohabs-hackathon`)**, defining project goals, three-repo scope, delivery milestones, non-negotiable engineering constraints, and formal plan verification.

---

## Planning Documents

| Document | Purpose |
| --- | --- |
| [README.md](./README.md) | Master project plan (Goal, Scope, Delivery Milestones, Core Constraints) aligned with [PRD.md](../PRD.md) |
| [plan-verification.md](./plan-verification.md) | Plan-level verification audit checking Goal/Scope/Constraint alignment, milestone soundness, and change-control conflict logs |

---

## 1. Project Goal & Scope

- **Goal:** Deliver a polished, mobile-first (`390px`) weekly shared staples, batch replenishment, cent-exact EUR cost-splitting, owner-protected Admin Console, and on-demand Belgian supermarket price scraper demo for **Cohabs Maison Louise (Ixelles, Brussels)**.
- **Three-Repo Scope:**
  1. `cohabs-hackathon` (Parent Workspace): Shared specs (`docs/`), `./run.sh` + `scripts/*.sh` POSIX automation, `docker-compose.yml`, and root CI.
  2. `cohab-hackathon-ui` (UI Submodule): Next.js 16 App Router UI, API route handlers, Drizzle schema/migrations, 12 studio product images (`p1.jpg`–`p12.jpg`) + fallback, and DigitalOcean App Platform CI/CD.
  3. `cohab-hackathon-scriper` (Scraper Submodule): On-demand local Belgian supermarket CLI (`Delhaize`, `Colruyt`, `Carrefour Market` via Open Prices Belgium + offline fixture) writing into PostgreSQL `products` and `scrape_runs`.

---

## 2. Delivery Milestones

| Milestone | Scope Summary | Status |
| --- | --- | --- |
| **`v0.1.0` — Hackathon MVP** | Preserved auth (`/login`, `/signup`, `/dashboard`, `/account`), Demo Persona Switcher, `/pantry`, `/catalog`, `/batch` (`split.ts`), `localStorage` fallback, initial Drizzle Postgres schema | `Complete` |
| **`v0.2.0` — Multi-Submodule Cloud, Admin & Scraper Release** | Split into UI & Scraper submodules, owner-bootstrapped `/admin` console (`orlinzer@gmail.com`), multi-house `/join/[code]`, 12s live sync, cent-exact `distributeCents`, custom items & recurring staples, Order History, WhatsApp/Payconiq/Tricount export, 12 product photos, DigitalOcean Cloud App, ISO/IEC/IEEE 29148 requirements & cumulative SDLC workflow | `Complete & Verified` |
| **`v0.3.0` — Future Maintenance & Extensions** | Post-hackathon enhancements executed via Agile mini-SDLC loops (`dev` -> `feature/*` -> `dev`, merging `main` only for cloud deploy) | `Open Backlog` |

---

## 3. Non-Negotiable Constraints

1. **Preserve Existing Auth Routes:** Never break `/login`, `/signup`, `/dashboard`, `/account`, or `/api/me`; keep 1-click Demo Persona Switching non-destructive (`DEMO_MODE=true`).
2. **Mobile-First (`390px`) & Visual System:** Warm coliving aesthetic (`#FAF8F5`, `#1C1917`, `#C85A32`, `#3D5A45`), zero horizontal overflow on `390x844`.
3. **No External Supermarket APIs in Web UI:** Live retail scraping lives strictly in `cohab-hackathon-scriper`; UI reads PostgreSQL `products` / `SEED_CATALOG.json`.
4. **Next.js 16 & DigitalOcean Dev DB Invariants:** `cacheComponents: true` (`await connection()`, `<Suspense>`), `src/proxy.ts` (never `middleware.ts`), `public`-schema `scripts/migrate.mjs` without `CREATE SCHEMA`, and pure `src/lib/split.ts`.
5. **Owner-Only Admin Bootstrap:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup; other users start as `member`.
6. **Cumulative SDLC + Git Branching Discipline:** Every change starts from `dev` (`feature/*` or `bugfix/*`), checks/updates Plan -> Requirements -> Design -> Implementation -> Tests with logged verification checks, merges back to `dev`, and merges to `main` only when deployment is needed.
