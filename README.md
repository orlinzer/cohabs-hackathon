# Cohabs Pantry — Maison Louise (`cohabs-hackathon`)

Mobile-first shared house staples, weekly batch replenishment cart, cent-exact EUR cost-splitting, owner-protected Admin Console, and on-demand Belgian supermarket scraper for **Cohabs Maison Louise (Ixelles, Brussels)**.

**Live Cloud App:** [https://cohabs-hackathon-2dp2h.ondigitalocean.app](https://cohabs-hackathon-2dp2h.ondigitalocean.app)

---

## Repository Structure (Submodules)

Modeled on `linzer-examples-ffapp`, this parent repository orchestrates two independent git submodules plus shared documentation and POSIX automation scripts:

| Component | Path | GitHub Repo | Purpose |
| --- | --- | --- | --- |
| **UI & API Submodule** | [`./cohab-hackathon-ui`](./cohab-hackathon-ui) | `orlinzer/cohab-hackathon-ui` | Next.js 16 App Router UI, API routes, Drizzle/Postgres migrations, product images, DigitalOcean CI/CD |
| **Scraper Submodule** | [`./cohab-hackathon-scriper`](./cohab-hackathon-scriper) | `orlinzer/cohab-hackathon-scriper` | On-demand local Belgian supermarket scraper (`Delhaize`, `Colruyt`, `Carrefour Market`) |
| **Operations CLI** | [`./run.sh`](./run.sh) + [`./scripts`](./scripts) | Parent | Unified POSIX wrapper (`./run.sh start`, `scrape`, `test`, `migrate`, etc.) |
| **Documentation** | [`./docs`](./docs/README.md) | Parent | PRD, Data Model, System Design, ADRs, Usage & Scripts Convention |

---

## Quickstart

### 1. Clone with Submodules

```sh
git clone --recurse-submodules https://github.com/orlinzer/cohabs-hackathon.git
cd cohabs-hackathon
```

### 2. Start Stack via `./run.sh` (Docker Compose)

```sh
./run.sh start
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/pantry`).

### 3. Run the On-Demand Supermarket Scraper

```sh
./run.sh scrape -- --store delhaize --limit 8
```

Refresh `/catalog` or `/admin` → **Catalog** to see freshly scraped Belgian supermarket items and `scrape_runs` audit logs.

### 4. Available `./run.sh` Commands

Run `./run.sh help` to list all commands:
- `./run.sh start` / `./run.sh stop` / `./run.sh restart` / `./run.sh build`
- `./run.sh migrate` — Apply Drizzle SQL migrations
- `./run.sh scrape [args...]` — Run on-demand supermarket scraper
- `./run.sh test` — Verify typecheck, lint, unit tests, and build in both submodules
- `./run.sh validate-sh` — Validate POSIX shell syntax across `run.sh` and `scripts/*.sh`
- `./run.sh version` / `./run.sh version-update <ver>`

---

## Key Features Implemented

- **Mobile-First Pantry (`/pantry`, `/catalog`, `/batch`, `/account`):** Warm coliving theme (`#FAF8F5`, `#1C1917`, `#C85A32`, `#3D5A45`), 1-click Demo Persona Switcher, bespoke product images (`p1.jpg`–`p12.jpg`), Home/Away toggle, custom items, recurring weekly staples, live 12s background sync, order history, and WhatsApp/Payconiq/Tricount export.
- **Cent-Exact Split Engine:** Largest-remainder cent distribution in `cohab-hackathon-ui/src/lib/split.ts` so member shares always sum to `grandTotal` with zero rounding drift.
- **Multi-House & Invite Links:** Create houses in `/admin`, share `/join/<inviteCode>`, and switch active houses in `/account`.
- **Owner-Only Admin Console (`/admin`):** Protected by server-side RBAC (`requireRole("admin")`). Only `orlinzer@gmail.com` (`INITIAL_ADMIN_EMAIL`) receives `admin` automatically on signup; admins can grant/revoke `admin` for other users, link users to housemates, manage houses/invites, edit/delete catalog products, inspect scraper runs, and audit orders.
- **Cloud CI/CD (`cohab-hackathon-ui/.github/workflows/deploy.yml`):** Pushing to `cohab-hackathon-ui` `main` runs Postgres migrations, unit & integration tests, typecheck, lint, and `next build`, then deploys automatically to DigitalOcean App Platform (`https://cohabs-hackathon-2dp2h.ondigitalocean.app`).

---

## Documentation Hub

Start at [`docs/README.md`](./docs/README.md) for:
- [Usage & Getting Started](./docs/usage/README.md)
- [11-Step SDLC & Verification Workflow](./docs/workflow/sdlc.md) & [Git Branching Workflow](./docs/workflow/git-branching.md)
- [Planning & Plan Verification](./docs/plans/README.md)
- [Requirements Analysis (`STK`, `FR`, `NFR`, `ARC`, `TEC`)](./docs/requirements/README.md)
- [System Architecture](./docs/design/system-architecture.md), [Design Verification](./docs/design/design-verification.md), & [Implementation Verification Log](./docs/design/implementation-verification.md)
- [Data & Storage](./docs/design/data-and-storage.md)
- [API & Integrations](./docs/design/api-and-integrations.md)
- [ADRs](./docs/adr/README.md)
- [Scripts Convention](./docs/workflow/scripts-convention.md)
