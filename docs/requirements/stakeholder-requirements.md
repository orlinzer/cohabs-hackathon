# Stakeholder & User Requirements — Cohabs Pantry

This document identifies every user persona and stakeholder group for **Cohabs Pantry — Maison Louise (`cohabs-hackathon`)**, captures what they need the software to accomplish (`STK-001` – `STK-008`), and defines the primary end-to-end user journeys that anchor functional and technical requirements.

---

## 1. Stakeholder & Persona Catalog

| ID     | Persona / Stakeholder                        | Description                                                                                                | Primary Surfaces                             | Primary Goals                                                                                                                                                 |
| ------ | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P1** | **Coliving Resident / Housemate**            | Resident of Cohabs Maison Louise (or another invited house) sharing staples (`Or`, `Tali`, `Lucas`, etc.). | Mobile Web (390px) `/pantry`, `/catalog`, `/batch`, `/account` | Flag running-low staples in one tap, toggle Home/Away weekly status, opt into shared items, add custom items, and see an exact EUR split.                    |
| **P2** | **Hackathon Judge / Live Demo Evaluator**    | Evaluator scanning the pitch QR code on a mobile phone against `https://cohabs-hackathon-2dp2h.ondigitalocean.app`. | Mobile Web (390px) (`DEMO_MODE=true`)        | Open the live app immediately, switch housemate personas in one click without destroying existing auth accounts, test splitting, and inspect the order export. |
| **P3** | **House Coordinator / Batch Organizer**      | Resident coordinating the Sunday 18:00 weekly supermarket order and Tricount/Payconiq settlement.          | Mobile/Desktop Web `/batch` & `/join/[code]` | Review consolidated batch quantities, check delivery fee savings, confirm the weekly order snapshot, export the aisle manifest to WhatsApp/Tricount, and share house invites. |
| **P4** | **Platform Owner & Admin (`orlinzer@gmail.com`)** | Project owner and promoted house/platform administrators.                                                  | Web Admin Console (`/admin`)                 | Sign in via strict owner-bootstrapped RBAC, promote/demote other users, link accounts to housemates, create houses, curate product prices, and audit scrapes & orders. |
| **P5** | **Supermarket Catalog Operator**             | Maintainer refreshing Belgian EUR retail prices (`Delhaize`, `Colruyt`, `Carrefour Market`) before a demo.  | Host CLI (`./run.sh scrape`) / Scraper container | Pull live Open Prices Belgium items (or offline fallback) on demand and upsert them cleanly into Postgres `products` with `scrape_runs` audit entries.      |
| **P6** | **Application Developer / AI Agent**         | Human engineer or coding agent cloning the repo, extending submodules, or debugging CI/DigitalOcean deploy. | Parent workspace CLI (`./run.sh`), GitHub CI | Clone recursively, run `./run.sh start` / `test` / `validate-sh`, follow documented Next.js 16 & DO DB invariants, and deploy `cohab-hackathon-ui` automatically. |

---

## 2. Stakeholder Requirements (`STK-001` – `STK-008`)

| ID          | Stakeholder(s) | Need Statement                                                                                                                                                                                                                      | Priority |
| ----------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| **STK-001** | P1, P2, P4     | Users and administrators need real credentialed sign-up and sign-in across all Pantry, Batch, Account, and Admin routes (`DEMO_MODE=false`), with signed-in **Sign out** and **Switch user** controls, device-remembered account suggestions on `/login` (`email` & `name` only, persisted after sign-out with inline **Forget** buttons), and owner-only admin bootstrap (`orlinzer@gmail.com`). | `Must`   |
| **STK-002** | P1, P2, P3     | Residents need multi-house coliving support with auto-seeded starter data, shareable `/join/[code]` invite links, per-device active house/persona context, Home/Away toggles, and multi-phone live state sync.                      | `Must`   |
| **STK-003** | P1, P2         | Housemates need a mobile-first pantry view, searchable Brussels supermarket catalog with product photography and dietary filters, recurring weekly staples, and custom product creation.                                             | `Must`   |
| **STK-004** | P1, P2, P3     | Coliving groups need a consolidated batch cart with cent-exact `all_home` vs. `opt_in` EUR cost splitting, flat delivery fee division, WhatsApp/Payconiq/Tricount order manifests, and persisted order history.                       | `Must`   |
| **STK-005** | P4             | Platform owner and delegated admins need a server-protected `/admin` console to manage user roles, link user accounts to housemates, create houses, update catalog prices, inspect scraper runs, and audit orders.                 | `Must`   |
| **STK-006** | P4, P5         | Operators need an on-demand local Belgian supermarket scraper (`cohab-hackathon-scriper`) that refreshes EUR retail products and logs audit runs into Postgres without exposing external scraping APIs in the web UI.                 | `Should` |
| **STK-007** | P1, P2, P4, P6 | All stakeholders need Zod-validated APIs, secure session cookies, Next.js 16 `cacheComponents` & `proxy.ts` safety, DigitalOcean Dev DB migration compatibility, offline `localStorage` fallback, and strict 390px mobile UX.       | `Must`   |
| **STK-008** | P6             | Developers and AI agents need cleanly separated UI and Scraper git submodules, unified POSIX `./run.sh` scripts, automated unit/Postgres integration/CI pipelines, and structured requirements/design/ADR documentation.              | `Must`   |
| **STK-009** | P1, P2, P3     | Coliving residents across Cohabs Brussels houses need proactive small-group activity matching based on interests, "want to try" goals, and weekly availability — forming confirmed micro-events at quorum with zero manual event organizing, icebreaker chat, calendar `.ics` export, and House Hero kudos. | `Must`   |
| **STK-010** | P4             | Cohabs Community Managers and Ops admins need a live **Ops Health & Retention Radar** in `/admin` tracking per-house engagement, isolated residents with 0 joined sparks, 1-click auto-spark matchmaking, cross-house connection rate, CM hours saved, and estimated renewal retention EUR impact. | `Must`   |
| **STK-011** | P1, P2, P3, P4 | Hackathon judges and residents need explicit *"Free This Weekend?"* opt-in (avoiding passive no-shows), chat-driven plan closing with explicit attendance lock-in, a 1-tap `My House Only` vs `All {City}` social scope toggle, measurable differentiation from static Ben clubs, and **"Cohabs HelloFresh" shared dinner kit logistics** with dietary adaptation and cent-exact splitting. | `Must`   |

---

## 3. Primary End-to-End User Journeys

These journeys define how individual requirements combine into coherent, testable vertical slices:

1. **Pitch QR Scan -> Persona Switch -> Cent-Exact Batch Split & WhatsApp Export (`P1`, `P2`, `P3`):**
   A hackathon judge scans the QR code on their phone (`390px` viewport), lands on `/pantry` for *Cohabs Maison Louise*, switches between seeded personas (`Or`, `Tali`, `Lucas`, etc.) via the 1-click switcher, toggles Home/Away status, flags olive oil or oat milk into the weekly batch, adds a custom house item in `/catalog`, inspects exact per-member EUR shares (summing to the exact cent total) in `/batch`, and opens **Confirm & Export Batch Order** to copy the WhatsApp/Tricount/Payconiq summary and save an entry to Order History.
2. **Multi-House Creation & Invite Onboarding (`P1`, `P3`, `P4`):**
   An admin creates a new Cohabs house in `/admin` (generating a unique invite code) and shares `/join/[code]`; another housemate opens the link, joins with their name and dietary preference, and switches between houses on `/account` with live updates synced across open devices every 12 seconds.
3. **Owner-Bootstrapped Admin Governance (`P4`):**
   A regular member signing up at `/signup` receives `member` role and is blocked from `/admin` (`307` redirect to `/dashboard?error=forbidden`) and `/api/admin/*` (`403`). The owner (`orlinzer@gmail.com`) receives `admin` automatically, signs in to `/admin`, promotes another team member to `admin` (while remaining protected from accidental demotion), links user accounts to housemates, adjusts catalog prices, and audits confirmed orders.
4. **On-Demand Belgian Supermarket Price Scrape (`P4`, `P5`):**
   Before a live demo, the operator runs `./run.sh scrape -- --store delhaize --limit 8` (or uses the `scraper` Compose profile); `cohab-hackathon-scriper` fetches live Belgian EUR prices from Open Prices Belgium (falling back cleanly to the offline fixture if network access is unavailable), normalizes categories/tags, upserts `products` by `external_code`, and records a `scrape_runs` log visible immediately in `/catalog` and `/admin`.
5. **Developer & AI Agent Onboarding -> CI/CD -> Live Cloud Verification (`P6`):**
   An engineer runs `git clone --recurse-submodules`, executes `./run.sh start` and `./run.sh test` locally, reads `docs/README.md` + `docs/requirements/README.md` to respect Next.js 16 & DigitalOcean DB invariants, and pushes changes to `cohab-hackathon-ui` `main` — triggering automated Drizzle migration tests, unit/integration checks, `next build`, and DigitalOcean App Platform deployment.
