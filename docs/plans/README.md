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

- **Goal:** Deliver a polished, mobile-first (`390px`) **Cohabs Spark** community activity matching & retention platform (evolved from the Cohabs Pantry foundation) for **Cohabs Brussels houses (`Flagey 10`, `Chatelain 50`, `Ambiorix 37`, `Parvis 16`)**, matching residents proactively by interests, "want to try" skills, and weekly availability without manual event organizing — while preserving credentialed authentication, multi-house `/join/[code]` onboarding, owner-protected Admin Console (`/admin` Ops Health & Retention Radar), CI/CD, and backward-safe Postgres tables.
- **Three-Repo Scope:**
  1. `cohabs-hackathon` (Parent Workspace): Shared specs (`docs/`), `./run.sh` + `scripts/*.sh` POSIX automation, `docker-compose.yml`, and root CI.
  2. `cohab-hackathon-ui` (UI Submodule): Next.js 16 App Router UI (`/matches`, `/explore`, `/my-sparks`, `/account`, `/join/[code]`, `/admin`), `/api/community/*` & `/api/admin/community` API route handlers, Drizzle schema/migrations (`0003_community_matching.sql`), pure matching engine (`src/lib/matcher.ts`), and DigitalOcean App Platform CI/CD.
  3. `cohab-hackathon-scriper` (Scraper Submodule): Preserved on-demand Belgian supermarket CLI (`Delhaize`, `Colruyt`, `Carrefour Market`) writing into legacy `products` and `scrape_runs` tables so existing submodule contracts and CI stay green.

---

## 2. Delivery Milestones

| Milestone | Scope Summary | Status |
| --- | --- | --- |
| **`v0.1.0` — Hackathon MVP** | Initial auth (`/login`, `/signup`, `/dashboard`, `/account`), Demo Persona Switcher, `/pantry`, `/catalog`, `/batch` (`split.ts`), `localStorage` fallback, initial Drizzle Postgres schema | `Complete` |
| **`v0.2.0` — Multi-Submodule Cloud, Admin & Scraper Release** | Split into UI & Scraper submodules, owner-bootstrapped `/admin` console (`orlinzer@gmail.com`), multi-house `/join/[code]`, 12s live sync, cent-exact `distributeCents`, custom items & recurring staples, Order History, WhatsApp/Payconiq/Tricount export, 12 product photos, DigitalOcean Cloud App, ISO/IEC/IEEE 29148 requirements & cumulative SDLC workflow | `Complete` |
| **`v0.3.0` — Real-World Credentialed Auth & Remembered Accounts** | Replaced passwordless Demo Persona Switcher with required sign-up/sign-in (`DEMO_MODE=false`), signed-in Sign Out / Switch User flows, device-remembered accounts on `/login` (`email` + `name` only) with inline Forget controls, auto-linked `house_members.user_id`, and strict `/admin` User Management RBAC | `Complete & Verified` |
| **`v0.4.0` — Cohabs Spark Community Matching & Ops Retention Radar** | Pivoted primary product flow from weekly grocery batch splitting to proactive micro-group community activity matching (`/matches`, `/explore`, `/my-sparks`, `/account`) with pure `matcher.ts` scoring & quorum confirmation, icebreaker chat, House Hero kudos, live pitch QR join, `/admin` Ops Health & Retention Radar, and additive zero-drop migration `0003_community_matching.sql` while preserving auth, house management, CI/CD, and legacy DB tables | `Complete & Verified` |
| **`v0.5.0` — Full Cohabs Mock Dataset & Multi-City Matching** | Replaced 4-house starter seed with the full synthetic Cohabs Hackathon dataset (`6` cities, `24` real houses, `532` active residents, `29` upcoming real events + attendees, `12` proactive Sparks) via `scripts/build-seed-from-mock.mjs`, batched DB seeding, same-city matching guardrails, city-scoped resident snapshots, city house switcher, and city-filterable `/admin` Ops Health Radar | `Complete & Verified` |
| **`v0.6.0` — Jury Survey Requirements & Dinner Kit Logistics** | Derived `STK-011` and `FR-COMM-006`–`FR-COMM-010` from the 6-judge survey: explicit *"Free This Weekend?"* opt-in + `6–8` group size, chat-driven plan finalization + **"Confirm I'm Showing Up"** lock-in, 1-tap `My House Only` vs `All {City}` scope toggle, `/admin` Opt-In Commitment & House-First Lift metrics, and **"Cohabs HelloFresh" Shared Dinner Kit & Logistics** inside Sparks (`0004_jury_feedback_enhancements.sql`) | `Complete & Verified` |
| **`v0.7.0` — Native Cohabs App Shell & Visual System Integration** | Embeds 100% of existing Cohabs Spark, Multi-City, Auth, and Admin Radar requirements natively inside an authentic 5-tab Cohabs resident app shell (`Feed` `/feed`, `Home` `/home`, `Chat` `/my-sparks`, `Community` `/matches` + `/explore`, `You` `/account`), featuring Ask Alfred floating quick-actions, Unlock Door CTA, House calendar/tickets/birthdays/clubs/people/houses directories, and Cohabs brand tokens (`#F8F1E7` cream, `#141413` ink, `#BDD1FF` pill CTAs, `#C2E5CE` mint cards, `#D9DFEA` filter pills, `Newsreader` editorial serif) | `Complete & Verified` |
| **`v0.8.0` — Full Cohabs Perks Catalog & Perk-Powered Event Suggestions** | Ingests all 22 real Cohabs partner perks from the screenshots (`src/lib/cohabs-perks.ts`) with completed descriptions/terms, adds a native `/perks` screen + Perk Detail sheet (`Offer terms`, 1-tap Promo Code copy, `Visit website`), and proactively recommends personalized **Perk-Powered Spark Events** across `/matches`, `/perks`, `/feed`, and `/account` | `Complete & Verified` |
| **`v0.9.0` — Full Requirements Spec, `@hackathon/ui` Library, Gemini 3-Stage Matcher & Stay-Length Retention** | Installs official `@hackathon/ui` components + `@hackathon/theme` (`logo`, `wordmark`, `qr-code`, `button`, `badge`, `card`, `switch`, `progress`, `alert`, `separator`, `tabs`), installs `@google/genai`, adds `0005_requirements_v090.sql` (`availabilities` & `partners` tables + lease stay-length/budget columns), proactive Opt-In pop-up with dual interest input, 3-way scope incl. Global Virtual + video links, Gemini 3-stage matching (`0.40/0.30/0.20/0.10` with fallback), suggestion/notification caps + quiet hours, lease stay-length retention tracking (`leases.csv`), and live `/pitch` QR view | `Complete & Verified` |
| **`v0.10.0` — Adriaan & Tali UX Review, Onboarding Wizard, Alfred Rebrand & Bug Fixes** | Adds guided 4-step post-signup onboarding wizard (`/onboarding`) with random demo assignment (`Flagey 10` or `Jourdan 20`), locks house switching to `/admin` Users, removes Hero Points / Badges / Kudos / Sync & Data / Join by Code / Flexible Availability Manager from `/account`, repairs `"Payments & Dinner Box Splits"` + `"Settings & Matching Preferences"`, replaces yellow highlights across `@hackathon/ui` with calm Cohabs cream/sage/periwinkle tones, rebrands "Sparks" -> **Meetups** and user-facing AI -> **Alfred**, adds multi-scope + all-days + precise time windows (`18:00–22:00`) + `"Any size"`, restricts HelloFresh Kits strictly to food meetups, makes in-app matches unlimited (caps push-only), fixes `"I'm in!"` & `"Pass"` state persistence races (`0006_v0100_onboarding_and_prefs.sql`) | `Complete & Verified` |

---

## 3. Non-Negotiable Constraints

1. **Real-World Credentialed Authentication & Account Memory:** Require valid email/password sign-up or sign-in (`DEMO_MODE=false` default) across `/pantry`, `/catalog`, `/batch`, `/account`, `/join/[code]`, `/dashboard`, `/admin`, and `/api/pantry/*` — never allow unauthenticated passwordless switching between users. Provide **Sign out** and **Switch user** while signed in, and remember signed-in accounts (`name` & `email` only — never passwords or tokens) on the device even after sign-out with inline **Forget** buttons on `/login`.
2. **Mobile-First (`390px`) & Visual System:** Authentic Cohabs resident app editorial aesthetic (`#F8F1E7` warm cream canvas, `#141413` ink, `#BDD1FF` periwinkle shadow pill CTAs, `#C2E5CE` mint announcement/calendar cards, `#D9DFEA` active filter pills, `Newsreader` editorial serif + `Geist` sans-serif), zero horizontal overflow on `390x844`.
3. **No External Supermarket APIs in Web UI:** Live retail scraping lives strictly in `cohab-hackathon-scriper`; UI reads PostgreSQL `products` / `SEED_CATALOG.json`.
4. **Next.js 16 & DigitalOcean Dev DB Invariants:** `cacheComponents: true` (`await connection()`, `<Suspense>`), `src/proxy.ts` (never `middleware.ts`), `public`-schema `scripts/migrate.mjs` without `CREATE SCHEMA`, and pure `src/lib/split.ts` + `src/lib/remembered-accounts.ts`.
5. **Owner-Only Admin Bootstrap & User Management:** Only `INITIAL_ADMIN_EMAIL` (`orlinzer@gmail.com`) receives `admin` automatically on signup; all others start as `member` and only promoted admins can open `/admin` to manage user roles.
6. **Cumulative SDLC + PR-Only Branching Discipline:** Every change starts from `dev` (`feature/*` or `bugfix/*`), checks/updates Plan -> Requirements -> Design -> Implementation -> Tests with logged verification checks, pushes the branch, and opens a **Pull Request targeting `dev`** for the repository owner to merge (AI agents **never** merge or push directly to `dev` or `main`). Open a `dev -> main` PR only when deployment is needed.
