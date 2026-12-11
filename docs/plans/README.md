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
| **`v0.1.0` — Hackathon MVP** | Initial auth (`/login`, `/signup`, `/dashboard`, `/account`), Demo Persona Switcher, `/pantry`, `/catalog`, `/batch` (`split.ts`), `localStorage` fallback, initial Drizzle Postgres schema | `Complete` |
| **`v0.2.0` — Multi-Submodule Cloud, Admin & Scraper Release** | Split into UI & Scraper submodules, owner-bootstrapped `/admin` console (`orlinzer@gmail.com`), multi-house `/join/[code]`, 12s live sync, cent-exact `distributeCents`, custom items & recurring staples, Order History, WhatsApp/Payconiq/Tricount export, 12 product photos, DigitalOcean Cloud App, ISO/IEC/IEEE 29148 requirements & cumulative SDLC workflow | `Complete` |
| **`v0.3.0` — Real-World Credentialed Auth & Remembered Accounts** | Replaced passwordless Demo Persona Switcher with required sign-up/sign-in (`DEMO_MODE=false`), signed-in Sign Out / Switch User flows, device-remembered accounts on `/login` (`email` + `name` only) with inline Forget controls, auto-linked `house_members.user_id`, and strict `/admin` User Management RBAC | `Complete & Verified` |

---

## 3. Non-Negotiable Constraints

1. **Real-World Credentialed Authentication & Account Memory:** Require valid email/password sign-up or sign-in (`DEMO_MODE=false` default) across `/pantry`, `/catalog`, `/batch`, `/account`, `/join/[code]`, `/dashboard`, `/admin`, and `/api/pantry/*` — never allow unauthenticated passwordless switching between users. Provide **Sign out** and **Switch user** while signed in, and remember signed-in accounts (`name` & `email` only — never passwords or tokens) on the device even after sign-out with inline **Forget** buttons on `/login`.
2. **Mobile-First (`390px`) & Visual System:** Warm coliving aesthetic (`#FAF8F5`, `#1C1917`, `#C85A32`, `#3D5A45`), zero horizontal overflow on `390x844`.
3. **No External Supermarket APIs in Web UI:** Live retail scraping lives strictly in `cohab-hackathon-scriper`; UI reads PostgreSQL `products` / `SEED_CATALOG.json`.
4. **Next.js 16 & DigitalOcean Dev DB Invariants:** `cacheComponents: true` (`await connection()`, `<Suspense>`), `src/proxy.ts` (never `middleware.ts`), `public`-schema `scripts/migrate.mjs` without `CREATE SCHEMA`, and pure `src/lib/split.ts` + `src/lib/remembered-accounts.ts`.
5. **Owner-Only Admin Bootstrap & User Management:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup; all others start as `member` and only promoted admins can open `/admin` to manage user roles.
6. **Cumulative SDLC + PR-Only Branching Discipline:** Every change starts from `dev` (`feature/*` or `bugfix/*`), checks/updates Plan -> Requirements -> Design -> Implementation -> Tests with logged verification checks, pushes the branch, and opens a **Pull Request targeting `dev`** for the repository owner to merge (AI agents **never** merge or push directly to `dev` or `main`). Open a `dev -> main` PR only when deployment is needed.
