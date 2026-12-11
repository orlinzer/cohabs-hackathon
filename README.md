# Cohabs Pantry — Maison Louise (Ixelles, Brussels)

Mobile-first shared house pantry, weekly batch replenishment cart, and fair EUR cost-splitting app built for **Cohabs Maison Louise** with Next.js 16, TypeScript, Tailwind CSS, PostgreSQL, and Drizzle ORM.

**Live Demo:** [https://cohabs-hackathon-2dp2h.ondigitalocean.app](https://cohabs-hackathon-2dp2h.ondigitalocean.app)

---

## Features

- **House Pantry (`/pantry`):** Quick **Home / Away** presence toggle for the active housemate, Sunday 18:00 batch summary, category filters (`Kitchen Basics`, `Coffee & Drinks`, `Cleaning & Home`, `Fresh Shared`), and 1-tap `Flag Low`, `Add to Batch`, and `Opt In/Out` actions.
- **Brussels Catalog (`/catalog`):** Searchable catalog of 12 pre-seeded Delhaize & Colruyt items in EUR (`docs/SEED_CATALOG.json`) with category and dietary filters (`Vegan`, `Vegetarian`, `Pescetarian`) and `Shared (Home)` vs. `Opt-In Group` add flow.
- **Batch Cart & Fair Split (`/batch`):** Live savings banner (`€5.95` delivery split across active payers + ~8% bulk discount estimate), itemized **Your Share** card, quantity & opt-in group controls, expandable housemate breakdown table, and **Confirm & Export Batch Order** modal with aisle grouping, **Copy WhatsApp/Tricount Summary**, and simulated supplier submission.
- **Account, Preferences & Auth (`/account`, `/login`, `/signup`, `/dashboard`, `/admin`):** 1-click **Demo Persona Switcher** (`Or`, `Tali`, `Lucas`, `Camille`, `Matteo`, `Sofia`), dietary tags, opt-in toggles, **Reset Demo Data**, and full PostgreSQL-backed email/password authentication + RBAC (`member` / `admin`).

---

## Local Development

### Option 1: Full Stack with Docker Compose (Recommended)

Runs PostgreSQL 17, applies Drizzle migrations, and starts the Next.js production app:

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/pantry`).

### Option 2: Postgres in Docker + Next.js Dev Server

```bash
cp .env.example .env
docker compose up -d db
npm install
npm run db:migrate
npm run dev
```

*(Note: If you run `npm run dev` without Postgres configured, the Pantry UI automatically falls back to `localStorage` persistence while `/api/health` and auth routes require `DATABASE_URL`.)*

---

## Environment Variables

See [`.env.example`](./.env.example):

| Variable | Description | Local Default |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/cohabs_hackathon` |
| `COOKIE_SECURE` | Set `false` for local HTTP (`localhost`); `true` in HTTPS prod | `false` in `.env.example` / `docker-compose.yml` |
| `DATABASE_CA_CERT` | Optional PEM CA certificate (injected by DigitalOcean App Platform) | — |
| `INITIAL_ADMIN_EMAIL` | Optional email auto-promoted to `admin` on signup (first user is always `admin`) | — |

---

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run unit tests (`node --test src/lib/split.test.ts`)
- `npm run db:generate` — Generate SQL migrations from `src/db/schema.ts`
- `npm run db:migrate` — Apply pending migrations via `scripts/migrate.mjs`
- `npm run db:studio` — Open Drizzle Studio

---

## Deployment (GitHub Actions → DigitalOcean App Platform)

Pushes to `main` trigger [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml):
1. **`ci` job:** Runs `npm ci`, `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build`.
2. **`deploy` job:** Deploys [`.do/app.yaml`](./.do/app.yaml) to DigitalOcean App Platform (Frankfurt `fra`) under project `a997833d-bec6-4586-9cc3-e2692c653768` using the `DIGITALOCEAN_ACCESS_TOKEN` secret.
3. App Platform provisions a PostgreSQL Dev Database (`db`), runs `npm run db:migrate` in a `PRE_DEPLOY` job, and starts `web` on port `3000`.

---

## Documentation for Contributors & AI Agents

- [Architecture & Engineering Handoff](./docs/ARCHITECTURE.md) — File map, database schema, DigitalOcean/Next.js 16 invariants, and next-step roadmap
- [Product Requirements (PRD)](./docs/PRD.md)
- [Data Model & Split Logic](./docs/DATA_MODEL.md)
- [Seed Catalog](./docs/SEED_CATALOG.json)
- [Workspace Agent Rules](./AGENTS.md)
