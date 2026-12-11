# Architectural & Technical Requirements — Cohabs Pantry

This document defines the **structural architectural requirements (`ARC-*`)** and **concrete technical, tooling, infrastructure, and CI/CD specifications (`TEC-*`)** for **Cohabs Pantry — Maison Louise (`cohabs-hackathon`)**. Quality and security invariants are referenced by ID from [non-functional-requirements.md](./non-functional-requirements.md) rather than restated.

---

## 1. High-Level System & Submodule Architecture

```mermaid
flowchart LR
    subgraph Parent["cohabs-hackathon (Parent Workspace)"]
        CLI["./run.sh + scripts/*.sh\n(start, stop, build, migrate, scrape, test, validate-sh)"]
        Compose["docker-compose.yml\n(db + web; opt-in scraper profile)"]
        Docs["docs/\n(PRD, Data Model, Requirements, Design, ADRs)"]
    end

    subgraph UI["cohab-hackathon-ui (Git Submodule -> DigitalOcean App Platform)"]
        Pages["Next.js 16 App Router (cacheComponents: true)\n/pantry, /catalog, /batch, /account, /join/[code], /admin, /login, /signup, /dashboard"]
        Proxy["src/proxy.ts + Auth/RBAC\n(scrypt, SHA-256 cookie sessions, INITIAL_ADMIN_EMAIL)"]
        APIs["Route Handlers (/api/health, /api/pantry/*, /api/admin/*)\nZod validation + DEMO_MODE guard"]
        Split["src/lib/split.ts\nPure TS Cent-Exact Split Engine"]
        Assets["data/SEED_CATALOG.json + public/images/products/p1..p12.jpg"]
    end

    subgraph Scraper["cohab-hackathon-scriper (Git Submodule — On-Demand CLI)"]
        OpenPrices["Open Prices Belgium Client\n(Delhaize, Colruyt, Carrefour Market EUR)"]
        Fixture["src/offline-fixture.ts + src/normalizer.ts\n(Category/Tag Normalization & Offline Fallback)"]
        Writer["src/db-writer.ts\n(Upsert products + Audit scrape_runs)"]
    end

    subgraph DB["PostgreSQL 17 (Local Docker & DigitalOcean Managed Dev DB)"]
        Tables["users, sessions, houses, products, scrape_runs,\nhouse_members, batch_items, batch_orders"]
        Migrate["scripts/migrate.mjs\n(public schema, pg_advisory_lock, SSL CA handling)"]
    end

    Pages --> APIs
    Proxy --> Pages
    Pages --> Split
    APIs --> Tables
    Assets --> APIs
    OpenPrices --> Fixture
    Fixture --> Writer
    Writer -->|"ON CONFLICT (external_code)"| Tables
    Migrate --> Tables
    CLI --> Compose
    Compose --> UI
    Compose -.->|"--profile scraper"| Scraper
```

---

## 2. Architectural Requirements (`ARC-001` – `ARC-007`)

| ID          | Architectural Requirement                                                                                                                                                                                                    | Rationale & Design Constraints                                                                                                                                                        | Fitness Function / Verification                                                                                                                          | Scope                 | Priority | Traces               | Status                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------- | -------------------- | ---------------------- |
| **ARC-001** | **Three-Repository Submodule Topology:** Structure `cohabs-hackathon` as a parent orchestration repository coordinating two independent private Git submodules: `cohab-hackathon-ui` (`orlinzer/cohab-hackathon-ui`) and `cohab-hackathon-scriper` (`orlinzer/cohab-hackathon-scriper`), alongside shared `docs/`, `docker-compose.yml`, and `./run.sh`. | Decouples Next.js cloud deployment triggers (`cohab-hackathon-ui` `.do/app.yaml` + `deploy.yml`) from on-demand local scraping (`cohab-hackathon-scriper`) while keeping workspace governance unified. | `.gitmodules` declares both submodules; parent `Workspace CI`, UI `deploy.yml`, and Scraper `ci.yml` execute independently and pass.                      | `Workspace`           | `Must`   | `STK-008`            | `Implemented (v0.2.0)` |
| **ARC-002** | **Shared PostgreSQL Catalog Contract & Scraper Isolation:** Prohibit all external Belgian supermarket HTTP calls inside `cohab-hackathon-ui`; isolate live Open Prices Belgium fetching inside `cohab-hackathon-scriper`, communicating with the web UI strictly via shared PostgreSQL `products` (`external_code` upsert key) and `scrape_runs` tables. | Keeps the live web request path deterministic, fast, and immune to external supermarket rate-limits or downtime during judge demos while still supporting fresh scraped data.         | Code inspection confirms zero external retail API fetches in `cohab-hackathon-ui`; `./run.sh scrape` writes directly to `products` & `scrape_runs`.      | `UI`, `Scraper`       | `Must`   | `STK-006`, `STK-008` | `Implemented (v0.2.0)` |
| **ARC-003** | **Pure Framework-Free Split Engine:** Keep `cohab-hackathon-ui/src/lib/split.ts` completely free of React, `server-only`, Next.js, and Drizzle DB imports (using `import type` only).                                          | Allows the core EUR split math (`calculateBatchSplit`, `distributeCents`) to execute directly under Node's native test runner with zero framework harness overhead.                   | `node --experimental-strip-types --test src/lib/split.test.ts` passes `11/11` assertions cleanly outside Next.js.                                        | `UI`                  | `Must`   | `STK-004`, `STK-007` | `Implemented (v0.1.0)` |
| **ARC-004** | **Server-Authoritative Auth & Next.js 16 Proxy Boundary:** Place optimistic route guards in `cohab-hackathon-ui/src/proxy.ts` (never `middleware.ts`), DB-verified session/role checks in `src/lib/auth.ts`, and owner-bootstrapped RBAC (`INITIAL_ADMIN_EMAIL`) in `src/lib/auth-service.ts`. | Matches Next.js 16 routing conventions and prevents client-only RBAC bypasses against `/admin` or `/api/admin/*`.                                                                      | `src/proxy.ts` exists without `middleware.ts`; live `GET /api/admin/users` returns `401` unauthenticated and `403` for members; owner stays non-demotable. | `UI`                  | `Must`   | `STK-001`, `STK-005`, `STK-007` | `Implemented (v0.2.0)` |
| **ARC-005** | **Multi-House Normalized Relational Schema:** Scope `house_members`, `batch_items`, and `batch_orders` by `house_id` while sharing global catalog `products` across houses and optionally linking `house_members.user_id` to `users.id`. | Enables multiple Cohabs houses (e.g., Maison Louise + invited houses) to run isolated weekly batches over a unified Belgian supermarket catalog.                                    | Drizzle schema & Postgres integration tests verify multi-house writes, `/join/[code]` membership creation, and house-scoped batch snapshots.               | `UI`                  | `Must`   | `STK-002`, `STK-003`, `STK-007` | `Implemented (v0.2.0)` |
| **ARC-006** | **Authenticated Session Identity & Device-Remembered Account List Architecture:** Resolve active housemate identity on the server from the signed-in session (`house_members.user_id`), persist active house selection (`localStorage`) per device, and maintain a separate sanitized list of remembered device accounts (`email`, `name`, `initials` only — zero secrets/tokens) in `localStorage` for password-verified quick sign-back-in and inline forgetting on `/login`. | Eliminates unauthenticated impersonation across users while keeping shared-device or mobile re-login and user switching fast and intuitive. | `remembered-accounts.test.ts` confirms case-insensitive upsert/forget behavior with zero credential fields; `/pantry` E2E verifies sign-out retention and forget removal. | `UI`                  | `Must`   | `STK-002`, `STK-007` | `Implemented (v0.3.0)` |
| **ARC-007** | **Profile-Isolated Local Compose vs. Submodule Cloud Deploy Architecture:** Keep `scraper` under `profiles: ["scraper"]` in parent `docker-compose.yml` while `cohab-hackathon-ui` self-contains `.do/app.yaml`, `Dockerfile`, and `deploy.yml` for DigitalOcean App Platform. | Lets developers start the web + Postgres stack cleanly without launching one-shot CLI jobs while enabling automated cloud deployment directly from the UI submodule.                    | `docker compose config` validates optional `scraper` profile; DigitalOcean deploys directly from `orlinzer/cohab-hackathon-ui` `main`.                     | `Workspace`           | `Must`   | `STK-007`, `STK-008` | `Implemented (v0.2.0)` |

---

## 3. Technical & Operational Requirements (`TEC-001` – `TEC-008`)

| ID          | Technical Requirement                                                                                                                                                                                                  | Concrete Implementation Standards & Verification                                                                                                                          | Scope                 | Priority | Delivery Mode     | Traces               | Status                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------- | ----------------- | -------------------- | ---------------------- |
| **TEC-001** | **Unified POSIX Workspace CLI (`./run.sh` + `scripts/*.sh`):** Provide executable POSIX shell scripts (`help`, `version`, `version-update`, `start`, `stop`, `restart`, `build`, `migrate`, `scrape`, `test`, `validate-sh`) reading `VERSION.txt` (`0.2.0`), modeled on `linzer-examples-ffapp`. | `./run.sh validate-sh` (`sh -n`) and `./run.sh test` exit `0` across all scripts and both submodules.                                                                     | `Workspace`           | `Must`   | `Live`            | `STK-008`            | `Implemented (v0.2.0)` |
| **TEC-002** | **Docker Compose Local Stack (`docker-compose.yml`):** Orchestrate `db` (`postgres:17-alpine` with `pg_isready` healthcheck), `web` (built from `./cohab-hackathon-ui` with `/api/health` healthcheck and `DEMO_MODE=false`), and profile-gated `scraper` (`./cohab-hackathon-scriper`). | `docker compose config >/dev/null` passes in CI; `./run.sh start` brings up `db` and `web` cleanly and passes full authenticated mobile E2E checks.                                      | `Workspace`           | `Must`   | `Live`            | `STK-007`, `STK-008` | `Implemented (v0.3.0)` |
| **TEC-003** | **Synchronized Seed Catalog & Bespoke Studio Photography:** Mirror `docs/SEED_CATALOG.json` into `cohab-hackathon-ui/data/SEED_CATALOG.json` alongside 12 studio product images (`public/images/products/p1.jpg`–`p12.jpg`) plus `fallback.svg`. | All 12 seeded products reference `/images/products/p1.jpg`–`p12.jpg`; live `GET /images/products/p1.jpg` returns HTTP `200` and `/api/pantry` serves 12 imaged products. | `Workspace`, `UI`     | `Must`   | `Live`            | `STK-003`, `STK-008` | `Implemented (v0.2.0)` |
| **TEC-004** | **Drizzle ORM Schema & Advisory-Locked Migration Runner:** Maintain SQL migrations `0000_friendly_warbound.sql`, `0001_rapid_bloodaxe.sql`, and `0002_remarkable_meggan.sql` executed by `cohab-hackathon-ui/scripts/migrate.mjs` under `pg_advisory_lock(74839201)` in `public` without `CREATE SCHEMA`. | Migrations execute cleanly on empty local Postgres 17 in CI (`Migrate, Test, Lint & Build`) and via DigitalOcean App Platform `pre_deploy` against Managed Dev DB.        | `UI`                  | `Must`   | `Live`            | `STK-007`, `STK-008` | `Implemented (v0.2.0)` |
| **TEC-005** | **Belgian Supermarket Scraper Implementation (`cohab-hackathon-scriper`):** Implement Open Prices Belgium querying for Belgian store locations (`Delhaize` `1408`/`1411`, `Carrefour Market` `2334`, `Colruyt` `3822`/`5881`/`1545`), tag classification filtering `en:plant-based-foods-and-beverages`, offline fixture fallback, and `Dockerfile`. | Running `./run.sh scrape -- --store delhaize --limit 6` upserted 6 Delhaize items into Postgres and logged `scrape_runs`.                                                 | `Scraper`             | `Should` | `Local On-Demand` | `STK-006`, `STK-008` | `Implemented (v0.2.0)` |
| **TEC-006** | **Automated Unit & Postgres Integration Verification Suites:** Maintain `split.test.ts` (11 unit tests), `integration.test.ts` (2 Postgres DB/split/order tests), `normalizer.test.ts` (4 scraper unit tests), and `npm run verify` across both submodules. | Local `./run.sh test` and `test:integration` pass; CI runs all unit, lint, typecheck, build, and Postgres container integration suites cleanly.                           | `All`                 | `Must`   | `Live`            | `STK-004`, `STK-006`, `STK-008` | `Implemented (v0.2.0)` |
| **TEC-007** | **Multi-Repo GitHub Actions CI/CD & DigitalOcean App Spec:** Run `Workspace CI` (`ci.yml` on parent without private submodule fetch), `Scraper CI` (`ci.yml`), and `Deploy to DigitalOcean App Platform` (`deploy.yml` + `.do/app.yaml` with `RUN_TIME`-scoped `NODE_ENV=production`). | Passing runs verified across all 3 repos: parent [`48739104964`](https://github.com/orlinzer/cohabs-hackathon/actions/runs/48739104964), UI [`48738576965`](https://github.com/orlinzer/cohab-hackathon-ui/actions/runs/48738576965), and scraper [`48737558151`](https://github.com/orlinzer/cohab-hackathon-scriper/actions/runs/48737558151); live app at `https://cohabs-hackathon-2dp2h.ondigitalocean.app`. | `Workspace`, `All`    | `Must`   | `Live`            | `STK-007`, `STK-008` | `Implemented (v0.2.0)` |
| **TEC-008** | **Standardized Documentation Suite & Always-On Agent Workflow (`docs/`):** Organize project knowledge following `linzer-examples-ffapp` into root [README.md](../../README.md), [AGENTS.md](../../AGENTS.md), [CLAUDE.md](../../CLAUDE.md), [copilot-instructions.md](../../.github/copilot-instructions.md), `.agents/rules/*`, submodule `AGENTS.md` files, [docs/README.md](../README.md), [PRD.md](../PRD.md), [DATA_MODEL.md](../DATA_MODEL.md), `docs/plans/*`, `docs/requirements/*`, `docs/design/*`, `docs/adr/*`, `docs/workflow/*` (`sdlc.md`, `git-branching.md`), and `docs/usage/*`. | All 55 requirement IDs trace cleanly across Plan, Requirements, Design, ADRs, Implementation, and verification logs with zero broken relative Markdown links. | `Workspace`           | `Must`   | `Live`            | `STK-008`            | `Implemented (v0.2.0)` |
